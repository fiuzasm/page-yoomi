import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Target, TrendingUp, Plus, Edit2, Trash2, CheckCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'

const schema = z.object({
  tipo: z.enum(['faturamento', 'pedidos', 'ticket_medio']),
  valor_meta: z.number().positive('Informe a meta'),
  mes_ano: z.string().min(7),
  descricao: z.string().optional(),
})
type Form = z.infer<typeof schema>

interface Meta {
  id: string
  tipo: string
  valor_meta: number
  valor_atual?: number
  mes_ano: string
  descricao?: string
}

const TIPO_LABEL: Record<string, string> = {
  faturamento: 'Faturamento',
  pedidos: 'Nº de Pedidos',
  ticket_medio: 'Ticket Médio',
}

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  const cor = pct >= 100 ? 'bg-green-500' : pct >= 70 ? 'bg-orange-500' : 'bg-blue-500'
  return (
    <div className="w-full bg-gray-100 rounded-full h-2.5">
      <div className={`${cor} h-2.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function MetasPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const [showForm, setShowForm] = useState(false)
  const [editando, setEditando] = useState<Meta | null>(null)
  const mesAtual = format(new Date(), 'yyyy-MM')

  // Busca dados reais do mês
  const { data: dadosMes } = useQuery({
    queryKey: ['metas-dados', mesAtual],
    queryFn: async () => {
      const inicio = startOfMonth(new Date()).toISOString()
      const fim = endOfMonth(new Date()).toISOString()
      const { data } = await supabase.from('pedidos')
        .select('total, status')
        .gte('created_at', inicio).lte('created_at', fim)
        .eq('status', 'entregue')
      const pedidos = data ?? []
      const faturamento = pedidos.reduce((s: number, p: { total: number }) => s + p.total, 0)
      const numPedidos = pedidos.length
      const ticket = numPedidos > 0 ? faturamento / numPedidos : 0
      return { faturamento, pedidos: numPedidos, ticket_medio: ticket }
    },
  })

  // Metas salvas no localStorage (sem tabela dedicada)
  const { data: metas = [], isLoading } = useQuery<Meta[]>({
    queryKey: ['metas-vendas'],
    queryFn: () => {
      try {
        const saved = localStorage.getItem('metas_vendas')
        return saved ? JSON.parse(saved) : []
      } catch { return [] }
    },
  })

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { tipo: 'faturamento', mes_ano: mesAtual },
  })
  const tipo = watch('tipo')

  function handleEdit(m: Meta) {
    setEditando(m)
    reset({ tipo: m.tipo as 'faturamento' | 'pedidos' | 'ticket_medio', valor_meta: m.valor_meta, mes_ano: m.mes_ano, descricao: m.descricao })
    setShowForm(true)
  }

  function handleClose() { setShowForm(false); setEditando(null); reset() }

  const salvar = useMutation({
    mutationFn: async (data: Form) => {
      const novaMeta: Meta = { id: editando?.id ?? crypto.randomUUID(), ...data }
      let lista = [...metas]
      if (editando) lista = lista.map(m => m.id === editando.id ? novaMeta : m)
      else lista.push(novaMeta)
      localStorage.setItem('metas_vendas', JSON.stringify(lista))
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['metas-vendas'] }); success('Meta salva!'); handleClose() },
    onError: () => showError('Erro ao salvar'),
  })

  const deletar = useMutation({
    mutationFn: async (id: string) => {
      const lista = metas.filter(m => m.id !== id)
      localStorage.setItem('metas_vendas', JSON.stringify(lista))
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['metas-vendas'] }); success('Meta removida') },
  })

  function getValorAtual(tipo: string) {
    if (!dadosMes) return 0
    if (tipo === 'faturamento') return dadosMes.faturamento
    if (tipo === 'pedidos') return dadosMes.pedidos
    if (tipo === 'ticket_medio') return dadosMes.ticket_medio
    return 0
  }

  if (isLoading) return <PageLoading />

  const metasMes = metas.filter(m => m.mes_ano === mesAtual)

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Metas de Vendas</h1>
          <p className="text-sm text-gray-500">{format(new Date(), 'MMMM yyyy', { locale: ptBR })}</p>
        </div>
        <Button onClick={() => { reset({ tipo: 'faturamento', mes_ano: mesAtual }); setShowForm(true) }}>
          <Plus className="h-4 w-4" /> Nova Meta
        </Button>
      </div>

      {/* Resumo atual */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { tipo: 'faturamento', label: 'Faturamento', valor: formatCurrency(dadosMes?.faturamento ?? 0), icon: TrendingUp },
          { tipo: 'pedidos', label: 'Pedidos', valor: String(dadosMes?.pedidos ?? 0), icon: CheckCircle },
          { tipo: 'ticket_medio', label: 'Ticket Médio', valor: formatCurrency(dadosMes?.ticket_medio ?? 0), icon: Target },
        ].map(({ label, valor, icon: Icon }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                <Icon className="h-4 w-4 text-orange-600" />
              </div>
              <p className="text-xs text-gray-500">{label} atual</p>
            </div>
            <p className="text-xl font-bold text-gray-900">{valor}</p>
          </div>
        ))}
      </div>

      {/* Metas com progress */}
      {metasMes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <Target className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="font-semibold text-gray-600">Nenhuma meta definida</p>
          <p className="text-sm text-gray-400 mt-1">Defina metas mensais para acompanhar o desempenho</p>
        </div>
      ) : (
        <div className="space-y-4">
          {metasMes.map(m => {
            const atual = getValorAtual(m.tipo)
            const pct = m.valor_meta > 0 ? Math.min((atual / m.valor_meta) * 100, 100) : 0
            const atingida = pct >= 100
            return (
              <div key={m.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${atingida ? 'bg-green-500' : 'bg-orange-500'}`} />
                    <span className="font-semibold text-gray-900">{TIPO_LABEL[m.tipo]}</span>
                    {m.descricao && <span className="text-xs text-gray-400">— {m.descricao}</span>}
                    {atingida && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">✓ Atingida!</span>}
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon-sm" variant="ghost" onClick={() => handleEdit(m)}><Edit2 className="h-3.5 w-3.5" /></Button>
                    <Button size="icon-sm" variant="ghost" onClick={() => deletar.mutate(m.id)} className="hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
                <ProgressBar value={atual} max={m.valor_meta} />
                <div className="flex justify-between mt-2 text-sm">
                  <span className="text-gray-500">
                    {m.tipo === 'pedidos' ? `${Math.round(atual)}` : formatCurrency(atual)}
                    {' '}<span className="text-gray-400">de</span>{' '}
                    {m.tipo === 'pedidos' ? m.valor_meta : formatCurrency(m.valor_meta)}
                  </span>
                  <span className={`font-bold ${atingida ? 'text-green-600' : 'text-orange-600'}`}>{Math.round(pct)}%</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editando ? 'Editar Meta' : 'Nova Meta'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(d => salvar.mutate(d))} className="space-y-4">
            <div>
              <Label>Tipo de meta</Label>
              <Select value={tipo} onValueChange={v => setValue('tipo', v as 'faturamento' | 'pedidos' | 'ticket_medio')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="faturamento">Faturamento (R$)</SelectItem>
                  <SelectItem value="pedidos">Número de Pedidos</SelectItem>
                  <SelectItem value="ticket_medio">Ticket Médio (R$)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Valor da meta</Label>
              <Input type="number" step="0.01" {...register('valor_meta', { valueAsNumber: true })} placeholder="Ex: 10000" />
              {errors.valor_meta && <p className="text-xs text-red-500 mt-1">{errors.valor_meta.message}</p>}
            </div>
            <div>
              <Label>Mês/Ano</Label>
              <Input type="month" {...register('mes_ano')} />
            </div>
            <div>
              <Label>Descrição (opcional)</Label>
              <Input {...register('descricao')} placeholder="Ex: Meta de lançamento..." />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
              <Button type="submit" disabled={isSubmitting}>Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
