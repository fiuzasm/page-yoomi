import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, AlertTriangle, CheckCircle, Clock, ShoppingBag, DollarSign, Package, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useRealtime } from '@/hooks/useRealtime'
import { formatCurrency, elapsedMinutes } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Pedido } from '@/types'

interface ConfigAlerta {
  id: string
  label: string
  desc: string
  ativo: boolean
  limiar?: number
  icon: React.ElementType
  cor: string
}

export function AlertasPage() {
  const { success } = useToast()
  const queryClient = useQueryClient()

  const [configs, setConfigs] = useState<ConfigAlerta[]>([
    { id: 'pedido_pendente', label: 'Pedido pendente há muito tempo', desc: 'Alerta quando um pedido fica pendente por mais de 10 minutos sem aceite', ativo: true, limiar: 10, icon: Clock, cor: 'text-orange-600' },
    { id: 'pedido_atrasado', label: 'Pedido atrasado', desc: 'Alerta quando o tempo estimado de entrega é ultrapassado', ativo: true, limiar: 15, icon: AlertTriangle, cor: 'text-red-600' },
    { id: 'sem_estoque', label: 'Produto indisponível', desc: 'Notifica quando um produto é marcado como indisponível', ativo: true, icon: Package, cor: 'text-gray-600' },
    { id: 'caixa_baixo', label: 'Caixa com valor baixo', desc: 'Alerta quando o caixa está abaixo do mínimo configurado', ativo: false, limiar: 50, icon: DollarSign, cor: 'text-yellow-600' },
    { id: 'novo_pedido', label: 'Novo pedido recebido', desc: 'Notificação sonora e visual para cada novo pedido', ativo: true, icon: ShoppingBag, cor: 'text-green-600' },
    { id: 'pedido_cancelado', label: 'Pedido cancelado', desc: 'Alerta imediato quando qualquer pedido é cancelado', ativo: true, icon: X, cor: 'text-red-600' },
  ])

  const { data: alertas = [], isLoading } = useQuery<{ pedido: Pedido; tipo: string; msg: string }[]>({
    queryKey: ['alertas-operacionais'],
    queryFn: async () => {
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
      const { data } = await supabase
        .from('pedidos')
        .select('*, cliente:clientes(*)')
        .gte('created_at', hoje.toISOString())
        .not('status', 'in', '(entregue,cancelado)')

      const pedidos = (data ?? []) as Pedido[]
      const result: { pedido: Pedido; tipo: string; msg: string }[] = []

      pedidos.forEach(p => {
        const min = elapsedMinutes(p.created_at)
        if (p.status === 'pendente' && min > 10) {
          result.push({ pedido: p, tipo: 'pedido_pendente', msg: `Pedido #${p.numero_pedido} aguarda aceite há ${min} min` })
        }
        if (p.tempo_estimado_min && min > p.tempo_estimado_min + 15) {
          result.push({ pedido: p, tipo: 'pedido_atrasado', msg: `Pedido #${p.numero_pedido} está ${min - p.tempo_estimado_min} min atrasado` })
        }
      })

      return result
    },
    refetchInterval: 60000,
  })

  useRealtime({ table: 'pedidos', queryKey: ['alertas-operacionais'] })

  const resolverAlerta = useMutation({
    mutationFn: async (_pedidoId: string) => { /* mock */ },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['alertas-operacionais'] }); success('Alerta resolvido') },
  })

  function toggleConfig(id: string) {
    setConfigs(prev => prev.map(c => c.id === id ? { ...c, ativo: !c.ativo } : c))
  }

  if (isLoading) return <PageLoading />

  const alertasCriticos = alertas.filter(a => a.tipo === 'pedido_atrasado').length
  const alertasAviso = alertas.filter(a => a.tipo !== 'pedido_atrasado').length

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Alertas Operacionais</h1>
          <p className="text-sm text-gray-500">{alertas.length} alertas ativos</p>
        </div>
        <div className="flex items-center gap-2">
          {alertasCriticos > 0 && (
            <span className="text-xs font-bold bg-red-100 text-red-700 px-2.5 py-1 rounded-full">{alertasCriticos} crítico{alertasCriticos > 1 ? 's' : ''}</span>
          )}
          {alertasAviso > 0 && (
            <span className="text-xs font-bold bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full">{alertasAviso} aviso{alertasAviso > 1 ? 's' : ''}</span>
          )}
        </div>
      </div>

      {/* Alertas ativos */}
      {alertas.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-900">Alertas Ativos Agora</h2>
          {alertas.map((a, i) => (
            <div key={`${a.pedido.id}-${a.tipo}-${i}`}
              className={`flex items-center gap-4 p-4 rounded-2xl border ${a.tipo === 'pedido_atrasado' ? 'border-red-200 bg-red-50' : 'border-yellow-200 bg-yellow-50'}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${a.tipo === 'pedido_atrasado' ? 'bg-red-100' : 'bg-yellow-100'}`}>
                {a.tipo === 'pedido_atrasado'
                  ? <AlertTriangle className="h-5 w-5 text-red-600" />
                  : <Clock className="h-5 w-5 text-yellow-600" />}
              </div>
              <div className="flex-1">
                <p className={`font-semibold text-sm ${a.tipo === 'pedido_atrasado' ? 'text-red-900' : 'text-yellow-900'}`}>{a.msg}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Cliente: {a.pedido.cliente?.nome ?? 'Não identificado'} — Total: {formatCurrency(a.pedido.total)}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => resolverAlerta.mutate(a.pedido.id)}>
                <CheckCircle className="h-3.5 w-3.5" /> Resolver
              </Button>
            </div>
          ))}
        </div>
      )}

      {alertas.length === 0 && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center">
          <CheckCircle className="h-10 w-10 text-green-500 mx-auto mb-2" />
          <p className="font-semibold text-green-800">Tudo certo! Nenhum alerta ativo.</p>
          <p className="text-sm text-green-600 mt-1">Todos os pedidos estão dentro do prazo esperado.</p>
        </div>
      )}

      {/* Configurações */}
      <div>
        <h2 className="font-semibold text-gray-900 mb-4">Configurar Alertas</h2>
        <div className="space-y-3">
          {configs.map(c => (
            <div key={c.id} className={`bg-white rounded-xl border p-4 flex items-center gap-4 ${c.ativo ? 'border-gray-200' : 'border-gray-100'}`}>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${c.ativo ? 'bg-orange-100' : 'bg-gray-100'}`}>
                <c.icon className={`h-4 w-4 ${c.ativo ? c.cor : 'text-gray-400'}`} />
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900 text-sm">{c.label}</p>
                <p className="text-xs text-gray-400">{c.desc}</p>
                {c.limiar !== undefined && c.ativo && (
                  <p className="text-xs text-orange-600 mt-0.5">Limiar atual: {c.limiar} min</p>
                )}
              </div>
              <Switch checked={c.ativo} onCheckedChange={() => toggleConfig(c.id)} />
            </div>
          ))}
        </div>
      </div>

      {/* Info */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
        <p className="text-sm text-blue-700 font-medium flex items-center gap-2">
          <Bell className="h-4 w-4" /> Como funcionam os alertas
        </p>
        <p className="text-xs text-blue-600 mt-1">
          Os alertas são verificados a cada 60 segundos. Alertas críticos (vermelho) exigem ação imediata.
          Avisos (amarelo) são informativos. Configure quais alertas você deseja receber acima.
        </p>
      </div>
    </div>
  )
}
