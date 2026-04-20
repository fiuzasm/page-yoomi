import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Printer, XCircle, Clock, ChevronRight, MessageCircle, AlertTriangle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useRealtime } from '@/hooks/useRealtime'
import { formatCurrency, elapsedMinutes, statusColor, statusLabel } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import type { Pedido, StatusPedido } from '@/types'

const STATUS_COLS: StatusPedido[] = ['pendente', 'aceito', 'em_preparo', 'pronto', 'saiu_entrega', 'entregue']

const MENSAGENS_WA: Record<StatusPedido, (p: Pedido) => string> = {
  aceito: (p) => `Olá${p.cliente?.nome ? ` ${p.cliente.nome}` : ''}! ✅ Seu pedido *#${p.numero_pedido}* foi aceito e está sendo preparado. Tempo estimado: *${p.tempo_estimado_min ?? 30} minutos*. Obrigado pela preferência! 🍽️`,
  em_preparo: (p) => `Olá! 👨‍🍳 Seu pedido *#${p.numero_pedido}* entrou na cozinha agora. Em breve estará prontinho!`,
  pronto: (p) => `Seu pedido *#${p.numero_pedido}* está pronto! 🎉 ${p.tipo === 'delivery' ? 'Aguarde nosso entregador.' : 'Pode vir retirar!'}`,
  saiu_entrega: (p) => `🛵 Pedido *#${p.numero_pedido}* saiu para entrega! Chegará em breve no endereço informado.`,
  entregue: (p) => `Obrigado${p.cliente?.nome ? ` ${p.cliente.nome}` : ''}! ❤️ Seu pedido *#${p.numero_pedido}* foi entregue. Esperamos que tenha gostado!`,
  pendente: () => '',
  cancelado: (p) => `Infelizmente seu pedido *#${p.numero_pedido}* foi cancelado. ${p.motivo_cancelamento ? `Motivo: ${p.motivo_cancelamento}` : ''} Sentimos muito!`,
}

function buildWhatsAppLink(telefone: string, msg: string) {
  const num = telefone.replace(/\D/g, '')
  const tel = num.startsWith('55') ? num : `55${num}`
  return `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`
}

export function PedidosPage() {
  const { success, error: showError } = useToast()
  const queryClient = useQueryClient()
  const [cancelando, setCancelando] = useState<Pedido | null>(null)
  const [motivoCancelamento, setMotivoCancelamento] = useState('')
  const [tempoPreparo, setTempoPreparo] = useState<{ pedido: Pedido; minutos: number } | null>(null)

  const { data: pedidos = [], isLoading } = useQuery<Pedido[]>({
    queryKey: ['pedidos-admin'],
    queryFn: async () => {
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
      const { data, error } = await supabase
        .from('pedidos')
        .select('*, cliente:clientes(*), itens:itens_pedido(*)')
        .gte('created_at', hoje.toISOString())
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as Pedido[]
    },
  })

  useRealtime({
    table: 'pedidos',
    queryKey: ['pedidos-admin'],
    onInsert: () => {
      try {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain); gain.connect(ctx.destination)
        osc.type = 'sine'; osc.frequency.value = 880
        gain.gain.setValueAtTime(0.3, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8)
        osc.start(); osc.stop(ctx.currentTime + 0.8)
      } catch {}
    },
  })

  const atualizarStatus = useMutation({
    mutationFn: async ({ id, status, tempo, motivo }: { id: string; status: StatusPedido; tempo?: number; motivo?: string }) => {
      const campos: Record<string, unknown> = { status }
      const agora = new Date().toISOString()
      if (status === 'aceito') { campos.aceito_em = agora; if (tempo) campos.tempo_estimado_min = tempo }
      if (status === 'em_preparo') campos.preparo_iniciado_em = agora
      if (status === 'pronto') campos.pronto_em = agora
      if (status === 'saiu_entrega') campos.saiu_entrega_em = agora
      if (status === 'entregue') campos.entregue_em = agora
      if (status === 'cancelado') { campos.cancelado_em = agora; campos.motivo_cancelamento = motivo ?? '' }
      const { error } = await supabase.from('pedidos').update(campos).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['pedidos-admin'] }); success('Status atualizado') },
    onError: () => showError('Erro ao atualizar status'),
  })

  const proximoStatus: Record<StatusPedido, StatusPedido | null> = {
    pendente: 'aceito',
    aceito: 'em_preparo',
    em_preparo: 'pronto',
    pronto: 'saiu_entrega',
    saiu_entrega: 'entregue',
    entregue: null,
    cancelado: null,
  }

  const labelProximo: Record<StatusPedido, string> = {
    pendente: 'Aceitar',
    aceito: 'Iniciar Preparo',
    em_preparo: 'Marcar Pronto',
    pronto: 'Saiu p/ Entrega',
    saiu_entrega: 'Entregue ✓',
    entregue: '',
    cancelado: '',
  }

  function handleProximo(pedido: Pedido) {
    const prox = proximoStatus[pedido.status]
    if (!prox) return
    if (pedido.status === 'pendente') {
      // Pede tempo de preparo
      setTempoPreparo({ pedido, minutos: 30 })
    } else {
      atualizarStatus.mutate({ id: pedido.id, status: prox })
    }
  }

  function confirmarAceite() {
    if (!tempoPreparo) return
    atualizarStatus.mutate({ id: tempoPreparo.pedido.id, status: 'aceito', tempo: tempoPreparo.minutos })
    setTempoPreparo(null)
  }

  function confirmarCancelamento() {
    if (!cancelando || !motivoCancelamento.trim()) return
    atualizarStatus.mutate({ id: cancelando.id, status: 'cancelado', motivo: motivoCancelamento })
    setCancelando(null)
    setMotivoCancelamento('')
  }

  if (isLoading) return <PageLoading />

  const pendentes = pedidos.filter(p => p.status === 'pendente').length

  return (
    <div className="p-4 md:p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pedidos de Hoje</h1>
          <p className="text-sm text-gray-500">{pedidos.length} pedido{pedidos.length !== 1 ? 's' : ''}{pendentes > 0 && ` — `}
            {pendentes > 0 && <span className="text-orange-600 font-semibold">{pendentes} aguardando aceite</span>}
          </p>
        </div>
      </div>

      {pedidos.length === 0 ? (
        <EmptyState icon={Clock} title="Nenhum pedido hoje" description="Os pedidos aparecerão aqui em tempo real" />
      ) : (
        <div className="overflow-x-auto -mx-4 md:mx-0 px-4 md:px-0">
          <div className="inline-flex gap-4 min-w-full pb-4">
            {STATUS_COLS.map(status => {
              const colPedidos = pedidos.filter(p => p.status === status)
              return (
                <div key={status} className="w-72 shrink-0">
                  <div className={`flex items-center justify-between mb-3 px-3 py-2 rounded-xl ${statusColor(status)}`}>
                    <span className="text-sm font-semibold">{statusLabel(status)}</span>
                    <span className="bg-white/70 text-xs font-bold px-2 py-0.5 rounded-full">{colPedidos.length}</span>
                  </div>
                  <div className="space-y-3">
                    {colPedidos.map(pedido => (
                      <PedidoCard
                        key={pedido.id}
                        pedido={pedido}
                        onProximo={() => handleProximo(pedido)}
                        labelProximo={labelProximo[pedido.status]}
                        showProximo={!!proximoStatus[pedido.status]}
                        onCancelar={() => setCancelando(pedido)}
                      />
                    ))}
                    {colPedidos.length === 0 && (
                      <div className="text-center py-8 text-sm text-gray-400 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                        Nenhum pedido
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Dialog: aceite com tempo */}
      <Dialog open={!!tempoPreparo} onOpenChange={() => setTempoPreparo(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Aceitar Pedido #{tempoPreparo?.pedido.numero_pedido}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-gray-600">Defina o tempo estimado de preparo + entrega:</p>
            <div className="grid grid-cols-3 gap-2">
              {[20, 30, 40, 45, 60, 90].map(t => (
                <button key={t} onClick={() => setTempoPreparo(prev => prev ? { ...prev, minutos: t } : prev)}
                  className={`py-2 rounded-xl text-sm font-medium border transition-colors ${tempoPreparo?.minutos === t ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                  {t} min
                </button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTempoPreparo(null)}>Cancelar</Button>
            <Button onClick={confirmarAceite}>✓ Aceitar Pedido</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: cancelamento */}
      <Dialog open={!!cancelando} onOpenChange={() => { setCancelando(null); setMotivoCancelamento('') }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" /> Cancelar Pedido #{cancelando?.numero_pedido}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-gray-600">Informe o motivo do cancelamento (obrigatório):</p>
            <div className="flex flex-wrap gap-2">
              {['Ingrediente indisponível', 'Fora da área de entrega', 'Loja fechando', 'Pedido duplicado'].map(m => (
                <button key={m} onClick={() => setMotivoCancelamento(m)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${motivoCancelamento === m ? 'bg-red-100 border-red-300 text-red-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                  {m}
                </button>
              ))}
            </div>
            <Label>Motivo</Label>
            <Textarea
              value={motivoCancelamento}
              onChange={e => setMotivoCancelamento(e.target.value)}
              placeholder="Descreva o motivo..."
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCancelando(null); setMotivoCancelamento('') }}>Voltar</Button>
            <Button variant="destructive" onClick={confirmarCancelamento} disabled={!motivoCancelamento.trim()}>
              Cancelar Pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PedidoCard({ pedido, onProximo, labelProximo, showProximo, onCancelar }: {
  pedido: Pedido
  onProximo: () => void
  labelProximo: string
  showProximo: boolean
  onCancelar: () => void
}) {
  const minutos = elapsedMinutes(pedido.created_at)
  const atrasado = minutos > (pedido.tempo_estimado_min ?? 45)
  const telefone = pedido.cliente?.telefone

  function abrirWhatsApp() {
    if (!telefone) return
    const msg = MENSAGENS_WA[pedido.status]?.(pedido)
    if (!msg) return
    window.open(buildWhatsAppLink(telefone, msg), '_blank')
  }

  return (
    <div className={`bg-white rounded-2xl border shadow-sm p-4 space-y-3 ${atrasado ? 'border-red-300 ring-1 ring-red-200' : 'border-gray-100'}`}>
      <div className="flex items-center justify-between">
        <span className="font-bold text-gray-900">#{pedido.numero_pedido}</span>
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Clock className={`h-3.5 w-3.5 ${atrasado ? 'text-red-500' : 'text-gray-400'}`} />
          <span className={atrasado ? 'text-red-600 font-semibold' : ''}>{minutos}min</span>
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-gray-800">{pedido.cliente?.nome ?? 'Cliente'}</p>
        <p className="text-xs text-gray-400">{pedido.tipo === 'delivery' ? '🛵 Delivery' : '🏠 Retirada'} · {pedido.forma_pagamento?.replace('_', ' ')}</p>
      </div>

      <div className="space-y-1">
        {(pedido.itens ?? []).map(item => (
          <div key={item.id} className="flex gap-2 text-xs">
            <span className="font-bold text-orange-600 w-5 shrink-0">{item.quantidade}x</span>
            <span className="text-gray-700">{item.nome_produto}</span>
          </div>
        ))}
      </div>

      {pedido.observacoes && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2 text-xs text-yellow-800">
          📌 {pedido.observacoes}
        </div>
      )}

      {pedido.motivo_cancelamento && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-2 text-xs text-red-800">
          ❌ {pedido.motivo_cancelamento}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-gray-100 pt-2">
        <span className="font-bold text-sm text-gray-900">{formatCurrency(pedido.total)}</span>
        <StatusBadge status={pedido.status} />
      </div>

      <div className="flex gap-1.5">
        {showProximo && (
          <Button size="sm" className="flex-1 text-xs h-8" onClick={onProximo}>
            {labelProximo}
          </Button>
        )}
        {(pedido.status === 'pendente' || pedido.status === 'aceito') && (
          <Button size="icon-sm" variant="destructive" onClick={onCancelar} title="Cancelar pedido">
            <XCircle className="h-3.5 w-3.5" />
          </Button>
        )}
        {telefone && pedido.status !== 'pendente' && (
          <Button size="icon-sm" variant="outline" onClick={abrirWhatsApp} title="Enviar WhatsApp" className="text-green-600 border-green-200 hover:bg-green-50">
            <MessageCircle className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button size="icon-sm" variant="outline" onClick={() => window.print()} title="Imprimir">
          <Printer className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}
