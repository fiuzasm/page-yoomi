import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowLeft, Truck, Plus, User, Phone, CheckCircle, Clock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { formatCurrency, formatDate, elapsedMinutes } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { EmptyState } from '@/components/shared/EmptyState'
import { useToast } from '@/components/ui/toast'
import { useRealtime } from '@/hooks/useRealtime'
import type { Pedido, Entregador } from '@/types'
import { useLoja } from '@/hooks/useLoja'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

const entregadorSchema = z.object({
  nome: z.string().min(2),
  telefone: z.string().optional(),
  veiculo: z.string().optional(),
  placa: z.string().optional(),
})
type EntregadorForm = z.infer<typeof entregadorSchema>

export function DeliveryPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [showFormEntregador, setShowFormEntregador] = useState(false)
  const [atribuindo, setAtribuindo] = useState<Pedido | null>(null)
  const [entregadorSelecionado, setEntregadorSelecionado] = useState('')

  const { data: pedidosEntrega = [], isLoading: loadingPedidos } = useQuery<Pedido[]>({
    queryKey: ['pedidos-entrega'],
    queryFn: async () => {
      const { data } = await supabase
        .from('pedidos')
        .select('*, cliente:clientes(*), itens:itens_pedido(*)')
        .in('status', ['pronto', 'saiu_entrega'])
        .eq('tipo', 'delivery')
        .order('created_at')
      return (data ?? []) as Pedido[]
    },
  })

  const { data: entregadores = [], isLoading: loadingEntregadores } = useQuery<Entregador[]>({
    queryKey: ['entregadores'],
    queryFn: async () => {
      const { data } = await supabase.from('entregadores').select('*').eq('ativo', true).order('nome')
      return (data ?? []) as Entregador[]
    },
  })

  useRealtime({ table: 'pedidos', queryKey: ['pedidos-entrega'] })

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<EntregadorForm>({ resolver: zodResolver(entregadorSchema) })

  const salvarEntregador = useMutation({
    mutationFn: async (data: EntregadorForm) => {
      await supabase.from('entregadores').insert({ ...data, loja_id: loja?.id })
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['entregadores'] }); success('Entregador cadastrado!'); setShowFormEntregador(false); reset() },
    onError: () => showError('Erro ao cadastrar'),
  })

  const atribuirEntregador = useMutation({
    mutationFn: async ({ pedidoId, entregadorId }: { pedidoId: string; entregadorId: string }) => {
      await Promise.all([
        supabase.from('pedidos').update({ status: 'saiu_entrega', saiu_entrega_em: new Date().toISOString() }).eq('id', pedidoId),
        supabase.from('entregas').insert({ pedido_id: pedidoId, entregador_id: entregadorId, status: 'atribuido', saiu_em: new Date().toISOString() }),
      ])
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pedidos-entrega'] })
      success('Entregador atribuído!')
      setAtribuindo(null)
      setEntregadorSelecionado('')
    },
    onError: () => showError('Erro ao atribuir'),
  })

  const marcarEntregue = useMutation({
    mutationFn: async (pedidoId: string) => {
      await supabase.from('pedidos').update({ status: 'entregue', entregue_em: new Date().toISOString() }).eq('id', pedidoId)
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['pedidos-entrega'] }); success('Pedido entregue!') },
  })

  const prontos = pedidosEntrega.filter(p => p.status === 'pronto')
  const emRota = pedidosEntrega.filter(p => p.status === 'saiu_entrega')

  if (loadingPedidos || loadingEntregadores) return <PageLoading />

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <Link to="/hub" className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"><ArrowLeft className="h-5 w-5" /></Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Delivery</h1>
          <p className="text-sm text-gray-500">{emRota.length} em rota • {prontos.length} aguardando</p>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-6 space-y-8">
        {/* Pedidos prontos */}
        <section>
          <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-500" />
            Aguardando Entregador ({prontos.length})
          </h2>
          {prontos.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm">
              Nenhum pedido aguardando entregador
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {prontos.map(p => (
                <div key={p.id} className="bg-white rounded-2xl border border-amber-200 shadow-sm p-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-bold text-gray-900">#{p.numero_pedido}</span>
                    <span className="text-xs text-amber-600 font-medium">{elapsedMinutes(p.created_at)}min</span>
                  </div>
                  <p className="text-sm font-medium">{p.cliente?.nome}</p>
                  <p className="text-xs text-gray-400 mb-3">{p.endereco_entrega?.bairro}, {p.endereco_entrega?.cidade}</p>
                  <p className="text-sm font-bold text-orange-600 mb-3">{formatCurrency(p.total)}</p>
                  <Button className="w-full" size="sm" onClick={() => setAtribuindo(p)}>
                    <Truck className="h-3.5 w-3.5" /> Atribuir Entregador
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Em rota */}
        <section>
          <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Truck className="h-5 w-5 text-blue-500" />
            Em Rota ({emRota.length})
          </h2>
          {emRota.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 text-sm">Nenhuma entrega em andamento</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {emRota.map(p => (
                <div key={p.id} className="bg-white rounded-2xl border border-blue-200 shadow-sm p-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-bold text-gray-900">#{p.numero_pedido}</span>
                    <span className="text-xs text-blue-600 font-medium">Em rota</span>
                  </div>
                  <p className="text-sm font-medium">{p.cliente?.nome}</p>
                  <p className="text-xs text-gray-400 mb-3">{p.endereco_entrega?.logradouro}, {p.endereco_entrega?.numero}</p>
                  <p className="text-sm font-bold text-orange-600 mb-3">{formatCurrency(p.total)}</p>
                  <Button className="w-full" size="sm" variant="success" onClick={() => marcarEntregue.mutate(p.id)}>
                    <CheckCircle className="h-3.5 w-3.5" /> Marcar Entregue
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Entregadores */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <User className="h-5 w-5 text-gray-500" /> Entregadores ({entregadores.length})
            </h2>
            <Button size="sm" onClick={() => setShowFormEntregador(true)}><Plus className="h-4 w-4" />Novo</Button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {entregadores.map(e => (
              <div key={e.id} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                  {e.nome.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{e.nome}</p>
                  {e.telefone && <p className="text-xs text-gray-400">{e.telefone}</p>}
                  {e.veiculo && <p className="text-xs text-gray-400">{e.veiculo} • {e.placa}</p>}
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${e.disponivel ? 'bg-green-500' : 'bg-gray-300'}`} />
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Modal atribuir entregador */}
      <Dialog open={!!atribuindo} onOpenChange={() => setAtribuindo(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Atribuir Entregador</DialogTitle></DialogHeader>
          <p className="text-sm text-gray-500">Pedido #{atribuindo?.numero_pedido} — {atribuindo?.cliente?.nome}</p>
          <Select value={entregadorSelecionado} onValueChange={setEntregadorSelecionado}>
            <SelectTrigger><SelectValue placeholder="Selecionar entregador..." /></SelectTrigger>
            <SelectContent>
              {entregadores.map(e => <SelectItem key={e.id} value={e.id}>{e.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAtribuindo(null)}>Cancelar</Button>
            <Button
              disabled={!entregadorSelecionado || atribuirEntregador.isPending}
              onClick={() => atribuindo && atribuirEntregador.mutate({ pedidoId: atribuindo.id, entregadorId: entregadorSelecionado })}
            >
              Atribuir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal novo entregador */}
      <Dialog open={showFormEntregador} onOpenChange={setShowFormEntregador}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Novo Entregador</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(d => salvarEntregador.mutate(d))} className="space-y-3">
            <div><Label>Nome *</Label><Input {...register('nome')} /></div>
            <div><Label>Telefone</Label><Input {...register('telefone')} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Veículo</Label><Input {...register('veiculo')} placeholder="Moto" /></div>
              <div><Label>Placa</Label><Input {...register('placa')} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowFormEntregador(false)}>Cancelar</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
