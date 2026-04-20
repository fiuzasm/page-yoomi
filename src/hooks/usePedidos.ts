import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Pedido, StatusPedido } from '@/types'

interface PedidosFilter {
  lojaId?: string
  status?: StatusPedido | StatusPedido[]
  date?: string
}

/** Hook para buscar e gerenciar pedidos. */
export function usePedidos(filter: PedidosFilter = {}) {
  const queryClient = useQueryClient()

  const query = useQuery<Pedido[]>({
    queryKey: ['pedidos', filter],
    queryFn: async () => {
      let q = supabase
        .from('pedidos')
        .select('*, cliente:clientes(*), itens:itens_pedido(*)')
        .order('created_at', { ascending: false })

      if (filter.lojaId) q = q.eq('loja_id', filter.lojaId)
      if (filter.status) {
        if (Array.isArray(filter.status)) q = q.in('status', filter.status)
        else q = q.eq('status', filter.status)
      }
      if (filter.date) q = q.gte('created_at', filter.date)

      const { data, error } = await q
      if (error) throw error
      return (data ?? []) as Pedido[]
    },
    refetchInterval: 30000,
  })

  const atualizarStatus = useMutation({
    mutationFn: async ({ id, status, extra = {} }: { id: string; status: StatusPedido; extra?: Record<string, unknown> }) => {
      const campos: Record<string, unknown> = { status, ...extra }
      const agora = new Date().toISOString()
      if (status === 'aceito') campos.aceito_em = agora
      if (status === 'em_preparo') campos.preparo_iniciado_em = agora
      if (status === 'pronto') campos.pronto_em = agora
      if (status === 'saiu_entrega') campos.saiu_entrega_em = agora
      if (status === 'entregue') campos.entregue_em = agora
      if (status === 'cancelado') campos.cancelado_em = agora

      const { error } = await supabase.from('pedidos').update(campos).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pedidos'] })
    },
  })

  return { ...query, atualizarStatus }
}
