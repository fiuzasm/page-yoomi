import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowLeft, TrendingUp, TrendingDown, DollarSign, Plus, CheckCircle, AlertTriangle } from 'lucide-react'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import { CATEGORIAS_CONTAS } from '@/lib/constants'
import type { ContaPagar } from '@/types'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { useLoja } from '@/hooks/useLoja'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

const contaSchema = z.object({
  descricao: z.string().min(2),
  fornecedor: z.string().optional(),
  categoria: z.string().optional(),
  valor: z.number().positive(),
  vencimento: z.string().min(1),
  recorrente: z.boolean(),
})
type ContaForm = z.infer<typeof contaSchema>

function useFinanceiro() {
  return useQuery({
    queryKey: ['financeiro'],
    queryFn: async () => {
      const inicio = startOfMonth(new Date()).toISOString()
      const fim = endOfMonth(new Date()).toISOString()

      const [pedidosRes, contasRes] = await Promise.all([
        supabase.from('pedidos').select('total, status, forma_pagamento, created_at, desconto').gte('created_at', inicio).lte('created_at', fim),
        supabase.from('contas_pagar').select('*').order('vencimento'),
      ])

      const pedidos = pedidosRes.data ?? []
      const contas = (contasRes.data ?? []) as ContaPagar[]

      const entregues = pedidos.filter((p: { status: string }) => p.status === 'entregue')
      const receitaBruta = entregues.reduce((s: number, p: { total: number }) => s + p.total, 0)
      const descontos = entregues.reduce((s: number, p: { desconto: number }) => s + (p.desconto ?? 0), 0)
      const receitaLiquida = receitaBruta - descontos

      const despesasPagas = contas.filter(c => c.status === 'pago').reduce((s, c) => s + (c.valor_pago ?? c.valor), 0)
      const lucroLiquido = receitaLiquida - despesasPagas
      const margem = receitaLiquida > 0 ? (lucroLiquido / receitaLiquida) * 100 : 0

      // Contas por status
      const hoje = new Date().toISOString().split('T')[0]
      const em3Dias = new Date(); em3Dias.setDate(em3Dias.getDate() + 3)
      const contasVencendo = contas.filter(c => c.status === 'pendente' && c.vencimento <= em3Dias.toISOString().split('T')[0])
      const contasAtrasadas = contas.filter(c => c.vencimento < hoje && c.status === 'pendente')

      // Por forma de pagamento
      const porForma: Record<string, number> = {}
      entregues.forEach((p: { forma_pagamento: string; total: number }) => {
        if (p.forma_pagamento) porForma[p.forma_pagamento] = (porForma[p.forma_pagamento] ?? 0) + p.total
      })

      return {
        receitaBruta, descontos, receitaLiquida, despesasPagas, lucroLiquido, margem,
        contas, contasVencendo, contasAtrasadas, porForma,
      }
    },
  })
}

export function FinanceiroPage() {
  const { data, isLoading } = useFinanceiro()
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [showForm, setShowForm] = useState(false)
  const [editando, setEditando] = useState<ContaPagar | null>(null)
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')

  const { register, handleSubmit, reset, setValue, formState: { isSubmitting } } = useForm<ContaForm>({
    resolver: zodResolver(contaSchema),
    defaultValues: { recorrente: false },
  })

  const onSubmitConta: SubmitHandler<ContaForm> = (data) => salvarConta.mutate(data)

  const salvarConta = useMutation({
    mutationFn: async (form: ContaForm) => {
      if (editando) {
        await supabase.from('contas_pagar').update(form).eq('id', editando.id)
      } else {
        await supabase.from('contas_pagar').insert({ ...form, loja_id: loja?.id })
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['financeiro'] }); success('Conta salva!'); handleClose() },
    onError: () => showError('Erro ao salvar'),
  })

  const pagarConta = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('contas_pagar').update({ status: 'pago', pago_em: new Date().toISOString().split('T')[0] }).eq('id', id)
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['financeiro'] }); success('Conta marcada como paga!') },
    onError: () => showError('Erro'),
  })

  function handleClose() { setShowForm(false); setEditando(null); reset() }

  if (isLoading) return <PageLoading />

  const contasFiltradas = (data?.contas ?? []).filter(c => filtroStatus === 'todos' || c.status === filtroStatus)

  const hoje = new Date().toISOString().split('T')[0]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <Link to="/hub" className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"><ArrowLeft className="h-5 w-5" /></Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Financeiro</h1>
          <p className="text-sm text-gray-500">{format(new Date(), 'MMMM yyyy', { locale: ptBR })}</p>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6">
        <Tabs defaultValue="dre">
          <TabsList className="mb-6">
            <TabsTrigger value="dre">DRE</TabsTrigger>
            <TabsTrigger value="contas">Contas a Pagar</TabsTrigger>
            <TabsTrigger value="pagamentos">Pagamentos</TabsTrigger>
          </TabsList>

          {/* DRE */}
          <TabsContent value="dre">
            <div className="space-y-6">
              {/* Alertas */}
              {(data?.contasAtrasadas.length ?? 0) > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" />
                  <p className="text-sm text-red-700">{data?.contasAtrasadas.length} conta(s) em atraso</p>
                </div>
              )}
              {(data?.contasVencendo.length ?? 0) > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                  <p className="text-sm text-amber-700">{data?.contasVencendo.length} conta(s) vencendo nos próximos 3 dias</p>
                </div>
              )}

              {/* Demonstrativo */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100">
                  <h2 className="font-bold text-gray-900">Demonstrativo de Resultados — Mês Atual</h2>
                </div>
                <div className="p-5 space-y-3">
                  <DRELinha label="Receita Bruta" valor={data?.receitaBruta ?? 0} bold />
                  <DRELinha label="(-) Descontos e Cupons" valor={-(data?.descontos ?? 0)} negative />
                  <DRELinha label="(=) Receita Líquida" valor={data?.receitaLiquida ?? 0} bold />
                  <div className="border-t border-gray-100 pt-3" />
                  <DRELinha label="(-) Despesas Operacionais" valor={-(data?.despesasPagas ?? 0)} negative />
                  <div className="border-t border-gray-100 pt-3" />
                  <DRELinha label="(=) Lucro Líquido" valor={data?.lucroLiquido ?? 0} bold highlight />
                  <DRELinha label="Margem de Lucro" valor={data?.margem ?? 0} isPercent />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Contas */}
          <TabsContent value="contas">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  {['todos', 'pendente', 'pago', 'atrasado'].map(s => (
                    <button
                      key={s}
                      onClick={() => setFiltroStatus(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                        filtroStatus === s ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {s === 'todos' ? 'Todos' : s}
                    </button>
                  ))}
                </div>
                <Button onClick={() => { reset(); setShowForm(true) }} size="sm"><Plus className="h-4 w-4" />Nova Conta</Button>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {contasFiltradas.length === 0 ? (
                  <p className="text-center text-gray-400 py-12 text-sm">Nenhuma conta encontrada</p>
                ) : contasFiltradas.map((c, i) => {
                  const atrasada = c.vencimento < hoje && c.status === 'pendente'
                  return (
                    <div key={c.id} className={`flex items-center gap-4 px-5 py-4 ${i !== 0 ? 'border-t border-gray-50' : ''}`}>
                      <div className={`w-2 h-8 rounded-full ${c.status === 'pago' ? 'bg-green-500' : atrasada ? 'bg-red-500' : 'bg-amber-500'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{c.descricao}</p>
                        <p className="text-xs text-gray-400">{c.fornecedor} • Vence: {formatDate(c.vencimento, 'dd/MM/yyyy')}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900">{formatCurrency(c.valor)}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          c.status === 'pago' ? 'bg-green-100 text-green-700' :
                          atrasada ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {c.status === 'pago' ? 'Pago' : atrasada ? 'Atrasada' : 'Pendente'}
                        </span>
                      </div>
                      {c.status === 'pendente' && (
                        <Button size="sm" variant="success" onClick={() => pagarConta.mutate(c.id)}>
                          <CheckCircle className="h-3.5 w-3.5" /> Pagar
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </TabsContent>

          {/* Pagamentos por forma */}
          <TabsContent value="pagamentos">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="font-bold text-gray-900 mb-4">Faturamento por Forma de Pagamento</h3>
              <div className="space-y-3">
                {Object.entries(data?.porForma ?? {}).map(([forma, valor]) => (
                  <div key={forma} className="flex items-center gap-4">
                    <span className="text-sm text-gray-600 w-28 capitalize">{forma.replace('_', ' ')}</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full"
                        style={{ width: `${((valor as number) / (data?.receitaBruta ?? 1)) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-gray-900 w-24 text-right">{formatCurrency(valor as number)}</span>
                  </div>
                ))}
                {Object.keys(data?.porForma ?? {}).length === 0 && (
                  <p className="text-center text-gray-400 py-8 text-sm">Sem dados de pagamento no período</p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal Nova Conta */}
      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Nova Conta a Pagar</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmitConta)} className="space-y-4">
            <div>
              <Label>Descrição *</Label>
              <Input {...register('descricao')} placeholder="Ex: Aluguel mensal" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Fornecedor</Label>
                <Input {...register('fornecedor')} placeholder="Opcional" />
              </div>
              <div>
                <Label>Categoria</Label>
                <Select onValueChange={v => setValue('categoria', v)}>
                  <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIAS_CONTAS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Valor *</Label>
                <Input type="number" step="0.01" {...register('valor', { valueAsNumber: true })} />
              </div>
              <div>
                <Label>Vencimento *</Label>
                <Input type="date" {...register('vencimento')} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="recorrente" {...register('recorrente')} className="accent-orange-500" />
              <Label htmlFor="recorrente">Recorrente (mensal)</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function DRELinha({ label, valor, bold, negative, highlight, isPercent }: {
  label: string; valor: number; bold?: boolean; negative?: boolean; highlight?: boolean; isPercent?: boolean;
}) {
  const color = highlight ? (valor >= 0 ? 'text-green-600' : 'text-red-600') : negative ? 'text-red-600' : 'text-gray-900'
  return (
    <div className={`flex items-center justify-between py-2 ${highlight ? 'bg-gray-50 rounded-lg px-3' : ''}`}>
      <span className={`text-sm ${bold ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>{label}</span>
      <span className={`text-sm font-${bold ? 'bold' : 'medium'} ${color}`}>
        {isPercent ? `${valor.toFixed(1)}%` : formatCurrency(Math.abs(valor))}
      </span>
    </div>
  )
}
