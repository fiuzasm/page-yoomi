import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TrendingUp, ShoppingBag, DollarSign, Clock, Users, Package } from 'lucide-react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { format, subDays, startOfDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import { MetricCard } from '@/components/shared/MetricCard'
import { PageLoading } from '@/components/shared/LoadingSpinner'

type Periodo = '1' | '7' | '14' | '30'

const periodos: { label: string; value: Periodo }[] = [
  { label: 'Hoje', value: '1' },
  { label: '7 dias', value: '7' },
  { label: '14 dias', value: '14' },
  { label: '30 dias', value: '30' },
]

function useDashboard(dias: number) {
  return useQuery({
    queryKey: ['dashboard', dias],
    queryFn: async () => {
      const from = startOfDay(subDays(new Date(), dias - 1)).toISOString()

      const { data: pedidos } = await supabase
        .from('pedidos')
        .select('*, itens:itens_pedido(*)')
        .gte('created_at', from)
        .order('created_at', { ascending: true })

      const entregues = (pedidos ?? []).filter((p: { status: string }) => p.status === 'entregue')
      const faturamento = entregues.reduce((s: number, p: { total: number }) => s + p.total, 0)
      const totalPedidos = (pedidos ?? []).length
      const ticketMedio = entregues.length > 0 ? faturamento / entregues.length : 0

      // Pedidos por hora (hoje)
      const porHora = Array.from({ length: 24 }, (_, h) => ({
        hora: `${h}h`,
        pedidos: (pedidos ?? []).filter((p: { created_at: string }) => new Date(p.created_at).getHours() === h).length,
      }))

      // Faturamento por dia
      const porDia = Array.from({ length: dias }, (_, i) => {
        const d = subDays(new Date(), dias - 1 - i)
        const dStr = format(d, 'dd/MM')
        const fat = entregues
          .filter((p: { created_at: string }) => format(new Date(p.created_at), 'dd/MM') === dStr)
          .reduce((s: number, p: { total: number }) => s + p.total, 0)
        return { dia: dStr, faturamento: fat }
      })

      // Top produtos
      const contagemProdutos: Record<string, { nome: string; qtd: number; valor: number }> = {}
      ;(pedidos ?? []).forEach((p: { itens?: { produto_id: string; nome_produto: string; quantidade: number; subtotal: number }[] }) => {
        ;(p.itens ?? []).forEach((item) => {
          if (!contagemProdutos[item.produto_id]) {
            contagemProdutos[item.produto_id] = { nome: item.nome_produto, qtd: 0, valor: 0 }
          }
          contagemProdutos[item.produto_id].qtd += item.quantidade
          contagemProdutos[item.produto_id].valor += item.subtotal
        })
      })
      const topProdutos = Object.values(contagemProdutos)
        .sort((a, b) => b.qtd - a.qtd)
        .slice(0, 5)

      return { faturamento, totalPedidos, ticketMedio, porHora, porDia, topProdutos, pedidos: pedidos ?? [] }
    },
  })
}

export function DashboardPage() {
  const [periodo, setPeriodo] = useState<Periodo>('7')
  const { data, isLoading } = useDashboard(parseInt(periodo))

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Visão geral do negócio</p>
        </div>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {periodos.map(p => (
            <button
              key={p.value}
              onClick={() => setPeriodo(p.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                periodo === p.value ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          title="Faturamento"
          value={formatCurrency(data?.faturamento ?? 0)}
          icon={TrendingUp}
          iconBg="bg-green-100"
          iconColor="text-green-600"
        />
        <MetricCard
          title="Total de Pedidos"
          value={data?.totalPedidos ?? 0}
          icon={ShoppingBag}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
        />
        <MetricCard
          title="Ticket Médio"
          value={formatCurrency(data?.ticketMedio ?? 0)}
          icon={DollarSign}
          iconBg="bg-purple-100"
          iconColor="text-purple-600"
        />
        <MetricCard
          title="Pedidos"
          value={data?.totalPedidos ?? 0}
          subtitle="no período"
          icon={Clock}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
        />
      </div>

      {/* Gráficos */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">Pedidos por Hora</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data?.porHora ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hora" tick={{ fontSize: 11 }} interval={3} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="pedidos" fill="#F97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">Faturamento por Dia</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data?.porDia ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `R$${v}`} />
              <Tooltip formatter={(v: unknown) => formatCurrency(v as number)} />
              <Line type="monotone" dataKey="faturamento" stroke="#F97316" strokeWidth={2} dot={{ fill: '#F97316' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top produtos */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">Top 5 Produtos Mais Vendidos</h3>
        <div className="space-y-3">
          {data?.topProdutos.map((prod, i) => (
            <div key={prod.nome} className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 text-xs font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <span className="flex-1 text-sm text-gray-700 font-medium">{prod.nome}</span>
              <span className="text-sm text-gray-500">{prod.qtd}x</span>
              <span className="text-sm font-semibold text-gray-900">{formatCurrency(prod.valor)}</span>
            </div>
          ))}
          {!data?.topProdutos.length && (
            <p className="text-sm text-gray-400 text-center py-4">Sem dados no período</p>
          )}
        </div>
      </div>

      {/* Últimos pedidos */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900 mb-4">Últimos Pedidos</h3>
        <div className="space-y-2">
          {(data?.pedidos ?? []).slice(0, 10).reverse().map((p: {
            id: string; numero_pedido: number; cliente?: { nome: string }; total: number; status: string; created_at: string
          }) => (
            <div key={p.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm font-semibold text-gray-500 w-8">#{p.numero_pedido}</span>
              <span className="flex-1 text-sm text-gray-700">{p.cliente?.nome ?? 'Cliente'}</span>
              <span className="text-sm font-bold text-gray-900">{formatCurrency(p.total)}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                p.status === 'entregue' ? 'bg-green-100 text-green-700' :
                p.status === 'cancelado' ? 'bg-red-100 text-red-700' :
                'bg-orange-100 text-orange-700'
              }`}>{p.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
