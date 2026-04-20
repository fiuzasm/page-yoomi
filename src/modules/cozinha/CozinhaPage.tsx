import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ArrowLeft, ChefHat, Clock, AlertTriangle, Maximize2, Minimize2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useRealtime } from '@/hooks/useRealtime'
import { elapsedMinutes, formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Pedido, StatusPedido } from '@/types'

const COLS: { status: StatusPedido; label: string; color: string; nextStatus: StatusPedido | null; nextLabel: string }[] = [
  { status: 'pendente', label: 'Pendentes', color: 'border-yellow-400 bg-yellow-50', nextStatus: 'aceito', nextLabel: 'Aceitar' },
  { status: 'aceito', label: 'Em Preparo', color: 'border-orange-400 bg-orange-50', nextStatus: 'em_preparo', nextLabel: 'Iniciar Preparo' },
  { status: 'em_preparo', label: 'Prontos', color: 'border-purple-400 bg-purple-50', nextStatus: 'pronto', nextLabel: 'Marcar Pronto' },
]

export function CozinhaPage() {
  const [now, setNow] = useState(new Date())
  const [fullscreen, setFullscreen] = useState(false)
  const queryClient = useQueryClient()
  const { success } = useToast()

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])

  const { data: pedidos = [], isLoading } = useQuery<Pedido[]>({
    queryKey: ['pedidos-cozinha'],
    queryFn: async () => {
      const { data } = await supabase
        .from('pedidos')
        .select('*, cliente:clientes(*), itens:itens_pedido(*)')
        .in('status', ['pendente', 'aceito', 'em_preparo', 'pronto'])
        .order('created_at')
      return (data ?? []) as Pedido[]
    },
  })

  useRealtime({
    table: 'pedidos',
    queryKey: ['pedidos-cozinha'],
    onInsert: () => {
      try {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain); gain.connect(ctx.destination)
        osc.type = 'triangle'; osc.frequency.value = 660
        gain.gain.setValueAtTime(0.4, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8)
        osc.start(); osc.stop(ctx.currentTime + 0.8)
      } catch {}
    },
  })

  const atualizarStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: StatusPedido }) => {
      const campos: Record<string, unknown> = { status }
      if (status === 'aceito') campos.aceito_em = new Date().toISOString()
      if (status === 'em_preparo') campos.preparo_iniciado_em = new Date().toISOString()
      if (status === 'pronto') campos.pronto_em = new Date().toISOString()
      await supabase.from('pedidos').update(campos).eq('id', id)
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['pedidos-cozinha'] }); success('Status atualizado') },
  })

  if (isLoading) return <PageLoading />

  const toggleFS = () => {
    if (!fullscreen) { document.documentElement.requestFullscreen?.() }
    else { document.exitFullscreen?.() }
    setFullscreen(!fullscreen)
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <Link to="/hub" className="p-2 rounded-lg hover:bg-gray-700 text-gray-400 hover:text-white">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <ChefHat className="h-6 w-6 text-orange-500" />
          <span className="font-bold text-lg">Cozinha</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold tabular-nums">{format(now, 'HH:mm:ss')}</p>
            <p className="text-xs text-gray-400 capitalize">{format(now, "EEEE, dd 'de' MMM", { locale: ptBR })}</p>
          </div>
          <button onClick={toggleFS} className="p-2 rounded-lg hover:bg-gray-700 text-gray-400">
            {fullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Kanban */}
      <div className="flex-1 overflow-x-auto p-6">
        <div className="inline-flex gap-5 h-full min-w-full">
          {COLS.map(col => {
            const colPedidos = pedidos.filter(p => p.status === col.status)
            return (
              <div key={col.status} className="w-80 shrink-0 flex flex-col">
                <div className={`flex items-center justify-between mb-4 px-4 py-3 rounded-xl border-l-4 ${col.color}`}>
                  <span className="font-bold text-gray-800">{col.label}</span>
                  <span className="bg-gray-800 text-white text-xs font-bold px-2 py-0.5 rounded-full">{colPedidos.length}</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4">
                  {colPedidos.map(pedido => {
                    const mins = elapsedMinutes(pedido.created_at)
                    const atrasado = mins > (pedido.tempo_estimado_min ?? 40)
                    return (
                      <div
                        key={pedido.id}
                        className={`bg-gray-800 rounded-2xl p-4 border-2 ${atrasado ? 'border-red-500' : 'border-gray-700'} space-y-3`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-lg text-white">#{pedido.numero_pedido}</span>
                          <div className={`flex items-center gap-1.5 text-sm ${atrasado ? 'text-red-400' : 'text-gray-400'}`}>
                            {atrasado && <AlertTriangle className="h-4 w-4" />}
                            <Clock className="h-4 w-4" />
                            <span className="font-mono font-bold">{mins}min</span>
                          </div>
                        </div>

                        <div>
                          <p className="text-sm font-medium text-white">{pedido.cliente?.nome ?? 'Cliente'}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${pedido.tipo === 'delivery' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'}`}>
                            {pedido.tipo === 'delivery' ? '🛵 Delivery' : '🏃 Retirada'}
                          </span>
                        </div>

                        {/* Itens */}
                        <div className="space-y-1.5">
                          {(pedido.itens ?? []).map(item => (
                            <div key={item.id} className="flex gap-2 text-sm">
                              <span className="font-bold text-orange-400 w-6 shrink-0">{item.quantidade}x</span>
                              <div>
                                <span className="text-gray-200">{item.nome_produto}</span>
                                {item.observacoes && (
                                  <p className="text-xs text-yellow-300 mt-0.5">↪ {item.observacoes}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Observações gerais */}
                        {pedido.observacoes && (
                          <div className="bg-yellow-500/20 border border-yellow-500/40 rounded-lg p-2.5 text-xs text-yellow-300">
                            📌 {pedido.observacoes}
                          </div>
                        )}

                        {/* Ação */}
                        {col.nextStatus && (
                          <Button
                            className="w-full"
                            onClick={() => atualizarStatus.mutate({ id: pedido.id, status: col.nextStatus! })}
                          >
                            {col.nextLabel}
                          </Button>
                        )}
                      </div>
                    )
                  })}

                  {colPedidos.length === 0 && (
                    <div className="text-center py-12 text-gray-600 border-2 border-dashed border-gray-700 rounded-xl">
                      Sem pedidos
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
