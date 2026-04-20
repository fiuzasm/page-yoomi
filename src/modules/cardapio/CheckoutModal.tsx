import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, CheckCircle, Truck, Store, CreditCard, Smartphone, Banknote, QrCode } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useCarrinho } from '@/hooks/useCarrinho'
import { formatCurrency, maskPhone, fetchCep } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Loja, ItemCarrinho } from '@/types'

const checkoutSchema = z.object({
  nome: z.string().min(2, 'Nome obrigatório'),
  telefone: z.string().min(14, 'Telefone inválido'),
  tipo: z.enum(['delivery', 'retirada']),
  forma_pagamento: z.enum(['dinheiro', 'pix', 'cartao_credito', 'cartao_debito']),
  cep: z.string().optional(),
  logradouro: z.string().optional(),
  numero: z.string().optional(),
  bairro: z.string().optional(),
  cidade: z.string().optional(),
  troco_para: z.number().optional(),
  observacoes: z.string().optional(),
})

type CheckoutForm = z.infer<typeof checkoutSchema>

export function CheckoutModal({ loja, itens, subtotal, onClose }: {
  loja: Loja
  itens: ItemCarrinho[]
  subtotal: number
  onClose: () => void
}) {
  const [step, setStep] = useState<'dados' | 'sucesso'>('dados')
  const [numeroPedido, setNumeroPedido] = useState<number | null>(null)
  const { clearCarrinho } = useCarrinho()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { tipo: 'delivery', forma_pagamento: 'pix' },
  })

  const tipo = watch('tipo')
  const pagamento = watch('forma_pagamento')
  const taxaEntrega = tipo === 'delivery' ? loja.taxa_entrega_base : 0
  const total = subtotal + taxaEntrega

  async function loadCep(cep: string) {
    const data = await fetchCep(cep)
    if (data) {
      setValue('logradouro', data.logradouro)
      setValue('bairro', data.bairro)
      setValue('cidade', data.localidade)
    }
  }

  const criarPedido = useMutation({
    mutationFn: async (form: CheckoutForm) => {
      // Buscar ou criar cliente
      let clienteId: string | null = null
      const { data: clienteExistente } = await supabase
        .from('clientes')
        .select('id')
        .eq('telefone', form.telefone)
        .single()

      if (clienteExistente) {
        clienteId = clienteExistente.id
      } else {
        const { data: novoCliente } = await supabase
          .from('clientes')
          .insert({ nome: form.nome, telefone: form.telefone, loja_id: loja.id })
          .select('id')
          .single()
        clienteId = novoCliente?.id ?? null
      }

      const enderecoEntrega = form.tipo === 'delivery' ? {
        cep: form.cep,
        logradouro: form.logradouro,
        numero: form.numero,
        bairro: form.bairro,
        cidade: form.cidade,
      } : null

      const { data: pedido, error } = await supabase
        .from('pedidos')
        .insert({
          loja_id: loja.id,
          cliente_id: clienteId,
          status: 'pendente',
          tipo: form.tipo,
          subtotal,
          taxa_entrega: taxaEntrega,
          desconto: 0,
          total,
          forma_pagamento: form.forma_pagamento,
          troco_para: form.troco_para,
          observacoes: form.observacoes,
          endereco_entrega: enderecoEntrega,
        })
        .select('id, numero_pedido')
        .single()

      if (error) throw error

      // Inserir itens
      await supabase.from('itens_pedido').insert(
        itens.map(i => ({
          pedido_id: pedido?.id,
          produto_id: i.produto.id,
          nome_produto: i.produto.nome,
          preco_unitario: i.produto.preco,
          quantidade: i.quantidade,
          subtotal: i.subtotal,
          observacoes: i.observacoes,
          adicionais: i.adicionais,
        }))
      )

      return pedido?.numero_pedido
    },
    onSuccess: (numero) => {
      setNumeroPedido(numero ?? null)
      setStep('sucesso')
      clearCarrinho()
    },
  })

  function onSubmit(data: CheckoutForm) {
    criarPedido.mutate(data)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white w-full max-w-md mx-4 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">Finalizar Pedido</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-gray-400" /></button>
        </div>

        {step === 'sucesso' ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Pedido Realizado!</h3>
            {numeroPedido && (
              <p className="text-gray-500 mt-1">Pedido #{numeroPedido}</p>
            )}
            <p className="text-sm text-gray-400 mt-2">
              Tempo estimado: {loja.tempo_entrega_min}–{loja.tempo_entrega_max} min
            </p>
            <Button className="w-full mt-6" onClick={onClose}>Fechar</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">
            {/* Tipo de entrega */}
            <div>
              <Label className="mb-2 block">Tipo de entrega</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'delivery', label: 'Delivery', icon: Truck },
                  { value: 'retirada', label: 'Retirar', icon: Store },
                ].map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setValue('tipo', value as 'delivery' | 'retirada')}
                    className={`flex items-center gap-2 p-3 rounded-xl border-2 text-sm font-medium transition-colors ${
                      tipo === value ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Endereço (se delivery) */}
            {tipo === 'delivery' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>CEP</Label>
                    <Input
                      {...register('cep')}
                      placeholder="00000-000"
                      onChange={e => {
                        const masked = e.target.value.replace(/\D/g, '').replace(/(\d{5})(\d)/, '$1-$2').slice(0, 9)
                        setValue('cep', masked)
                        if (masked.replace(/\D/g, '').length === 8) loadCep(masked)
                      }}
                    />
                  </div>
                  <div>
                    <Label>Número</Label>
                    <Input {...register('numero')} placeholder="123" />
                  </div>
                </div>
                <div>
                  <Label>Logradouro</Label>
                  <Input {...register('logradouro')} placeholder="Rua..." />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Bairro</Label>
                    <Input {...register('bairro')} placeholder="Bairro" />
                  </div>
                  <div>
                    <Label>Cidade</Label>
                    <Input {...register('cidade')} placeholder="Cidade" />
                  </div>
                </div>
              </div>
            )}

            {/* Dados pessoais */}
            <div className="space-y-3">
              <div>
                <Label>Nome *</Label>
                <Input {...register('nome')} placeholder="Seu nome" />
                {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
              </div>
              <div>
                <Label>Telefone / WhatsApp *</Label>
                <Input
                  {...register('telefone')}
                  placeholder="(00) 00000-0000"
                  onChange={e => setValue('telefone', maskPhone(e.target.value))}
                />
                {errors.telefone && <p className="text-xs text-red-500 mt-1">{errors.telefone.message}</p>}
              </div>
            </div>

            {/* Forma de pagamento */}
            <div>
              <Label className="mb-2 block">Pagamento</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'pix', label: 'PIX', icon: QrCode },
                  { value: 'dinheiro', label: 'Dinheiro', icon: Banknote },
                  { value: 'cartao_credito', label: 'Crédito', icon: CreditCard },
                  { value: 'cartao_debito', label: 'Débito', icon: Smartphone },
                ].map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setValue('forma_pagamento', value as CheckoutForm['forma_pagamento'])}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border-2 text-xs font-medium transition-colors ${
                      pagamento === value ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Troco */}
            {pagamento === 'dinheiro' && (
              <div>
                <Label>Troco para quanto?</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="R$ 0,00"
                  {...register('troco_para', { valueAsNumber: true })}
                />
              </div>
            )}

            {/* Observações */}
            <div>
              <Label>Observações</Label>
              <textarea
                {...register('observacoes')}
                className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-500"
                rows={2}
                placeholder="Alguma observação sobre o pedido?"
              />
            </div>

            {/* Resumo */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Entrega</span>
                <span>{taxaEntrega === 0 ? 'Grátis' : formatCurrency(taxaEntrega)}</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 text-base border-t border-gray-200 pt-1.5 mt-1.5">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={criarPedido.isPending}>
              {criarPedido.isPending ? 'Enviando pedido...' : `Confirmar Pedido • ${formatCurrency(total)}`}
            </Button>

            {criarPedido.isError && (
              <p className="text-xs text-red-500 text-center">Erro ao enviar pedido. Tente novamente.</p>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
