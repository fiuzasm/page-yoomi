import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Store, Save } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Loja } from '@/types'

const schema = z.object({
  nome: z.string().min(2),
  telefone: z.string().optional(),
  whatsapp: z.string().optional(),
  endereco: z.string().optional(),
  cor_primaria: z.string(),
  pedido_minimo: z.number().min(0),
  taxa_entrega_base: z.number().min(0),
  tempo_entrega_min: z.number().min(1),
  tempo_entrega_max: z.number().min(1),
  aceita_dinheiro: z.boolean(),
  aceita_pix: z.boolean(),
  aceita_cartao: z.boolean(),
})
type LojaForm = z.infer<typeof schema>

export function LojaPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()

  const { data: loja, isLoading } = useQuery<Loja | null>({
    queryKey: ['loja'],
    queryFn: async () => {
      const { data } = await supabase.from('lojas').select('*').single()
      return data as Loja | null
    },
  })

  const { register, handleSubmit, setValue, watch, reset, formState: { isSubmitting } } = useForm<LojaForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      cor_primaria: '#F97316',
      pedido_minimo: 0,
      taxa_entrega_base: 0,
      tempo_entrega_min: 30,
      tempo_entrega_max: 60,
      aceita_dinheiro: true,
      aceita_pix: true,
      aceita_cartao: true,
    },
  })

  useEffect(() => {
    if (loja) reset({
      nome: loja.nome,
      telefone: loja.telefone ?? '',
      whatsapp: loja.whatsapp ?? '',
      endereco: loja.endereco ?? '',
      cor_primaria: loja.cor_primaria,
      pedido_minimo: loja.pedido_minimo,
      taxa_entrega_base: loja.taxa_entrega_base,
      tempo_entrega_min: loja.tempo_entrega_min,
      tempo_entrega_max: loja.tempo_entrega_max,
      aceita_dinheiro: loja.aceita_dinheiro,
      aceita_pix: loja.aceita_pix,
      aceita_cartao: loja.aceita_cartao,
    })
  }, [loja, reset])

  const salvar = useMutation({
    mutationFn: async (data: LojaForm) => {
      if (loja) {
        const { error } = await supabase.from('lojas').update(data).eq('id', loja.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('lojas').insert(data)
        if (error) throw error
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['loja'] }); success('Loja atualizada!') },
    onError: () => showError('Erro ao salvar configurações'),
  })

  const aceita_dinheiro = watch('aceita_dinheiro')
  const aceita_pix = watch('aceita_pix')
  const aceita_cartao = watch('aceita_cartao')

  const onSubmit: SubmitHandler<LojaForm> = (data) => salvar.mutate(data)

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Store className="h-6 w-6 text-orange-500" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Minha Loja</h1>
          <p className="text-sm text-gray-500">Configurações gerais</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Dados básicos */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">Dados da Loja</h2>
          <div>
            <Label>Nome da loja *</Label>
            <Input {...register('nome')} placeholder="Meu Restaurante" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Telefone</Label>
              <Input {...register('telefone')} placeholder="(00) 00000-0000" />
            </div>
            <div>
              <Label>WhatsApp</Label>
              <Input {...register('whatsapp')} placeholder="(00) 00000-0000" />
            </div>
          </div>
          <div>
            <Label>Endereço</Label>
            <Input {...register('endereco')} placeholder="Rua..." />
          </div>
        </div>

        {/* Visual */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">Personalização</h2>
          <div className="flex items-center gap-4">
            <div>
              <Label>Cor principal</Label>
              <div className="flex items-center gap-3 mt-1.5">
                <input type="color" {...register('cor_primaria')} className="w-10 h-10 rounded-lg cursor-pointer border-0" />
                <Input {...register('cor_primaria')} className="w-28 font-mono" />
              </div>
            </div>
          </div>
        </div>

        {/* Delivery */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">Configurações de Entrega</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Pedido mínimo (R$)</Label>
              <Input type="number" step="0.01" {...register('pedido_minimo', { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Taxa base de entrega (R$)</Label>
              <Input type="number" step="0.01" {...register('taxa_entrega_base', { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Tempo mínimo (min)</Label>
              <Input type="number" {...register('tempo_entrega_min', { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Tempo máximo (min)</Label>
              <Input type="number" {...register('tempo_entrega_max', { valueAsNumber: true })} />
            </div>
          </div>
        </div>

        {/* Pagamentos */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">Formas de Pagamento</h2>
          <div className="space-y-3">
            {[
              { key: 'aceita_dinheiro' as const, label: 'Dinheiro', value: aceita_dinheiro },
              { key: 'aceita_pix' as const, label: 'PIX', value: aceita_pix },
              { key: 'aceita_cartao' as const, label: 'Cartão (Crédito e Débito)', value: aceita_cartao },
            ].map(({ key, label, value }) => (
              <div key={key} className="flex items-center justify-between">
                <Label>{label}</Label>
                <Switch checked={value} onCheckedChange={v => setValue(key, v)} />
              </div>
            ))}
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          <Save className="h-4 w-4" />
          {isSubmitting ? 'Salvando...' : 'Salvar Configurações'}
        </Button>
      </form>
    </div>
  )
}
