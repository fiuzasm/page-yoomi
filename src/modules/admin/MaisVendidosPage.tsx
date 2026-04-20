import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TrendingUp, Package } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { subDays, startOfDay } from 'date-fns'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import { PageLoading } from '@/components/shared/LoadingSpinner'

type Periodo = '7' | '14' | '30' | '90'

const periodos: { label: string; value: Periodo }[] = [
  { label: '7 dias', value: '7' },
  { label: '14 dias', value: '14' },
  { label: '30 dias', value: '30' },
  { label: '90 dias', value: '90' },
]

interface ProdutoRanking {
  produto_id: string
  nome: string
  qtd: number
  valor: number
  pedidos: number
}

function useMaisVendidos(dias: number) {
  return useQuery<ProdutoRanking[]>({
    queryKey: ['mais-vendidos', dias],
    queryFn: async () => {
      const from = startOfDay(subDays(new Date(), dias - 1)).toISOString()
      const { data } = await supabase
        .from('itens_pedido')
        .select('produto_id, nome_produto, quantidade, subtotal, pedido:pedidos(created_at, status)')
        .gte('pedido.created_at', from)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const itens = (data ?? []) as any[]

      const ranking: Record<string, ProdutoRanking> = {}
      itens.forEach((item: any) => {
        const pedidoStatus = Array.isArray(item.pedido) ? item.pedido[0]?.status : item.pedido?.status
        if (pedidoStatus === 'cancelado') return
        const id = item.produto_id ?? item.nome_produto
        if (!ranking[id]) ranking[id] = { produto_id: id, nome: item.nome_produto, qtd: 0, valor: 0, pedidos: 0 }
        ranking[id].qtd += item.quantidade
        ranking[id].valor += item.subtotal
        ranking[id].pedidos += 1
      })

      return Object.values(ranking).sort((a, b) => b.qtd - a.qtd).slice(0, 20)
    },
  })
}

const MEDALS = ['🥇', '🥈', '🥉']

export function MaisVendidosPage() {
  const [periodo, setPeriodo] = useState<Periodo>('30')
  const { data: produtos = [], isLoading } = useMaisVendidos(parseInt(periodo))

  if (isLoading) return <PageLoading />

  const top5 = produtos.slice(0, 5)
  const maxQtd = top5[0]?.qtd ?? 1

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mais Vendidos</h1>
          <p className="text-sm text-gray-500">Ranking de produtos por período</p>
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

      {/* Cards topo 3 */}
      {produtos.length >= 3 && (
        <div className="grid grid-cols-3 gap-4">
          {produtos.slice(0, 3).map((p, i) => (
            <div key={p.produto_id} className={`bg-white rounded-2xl border shadow-sm p-5 text-center ${i === 0 ? 'border-yellow-200 bg-yellow-50' : 'border-gray-100'}`}>
              <div className="text-3xl mb-2">{MEDALS[i]}</div>
              <p className="font-bold text-gray-900 text-sm mb-1 line-clamp-2">{p.nome}</p>
              <p className="text-2xl font-bold text-orange-600">{p.qtd}x</p>
              <p className="text-xs text-gray-500 mt-1">{formatCurrency(p.valor)} em vendas</p>
            </div>
          ))}
        </div>
      )}

      {/* Gráfico */}
      {top5.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Top 5 — Unidades vendidas</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={top5} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="nome" tick={{ fontSize: 11 }} width={120} />
              <Tooltip formatter={(v: unknown) => [`${v} unid.`, 'Vendas']} />
              <Bar dataKey="qtd" fill="#F97316" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Tabela completa */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">Ranking Completo</h3>
        </div>
        {produtos.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">Nenhuma venda no período</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50">
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500">#</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500">Produto</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Unidades</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Receita</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Participação</th>
              </tr>
            </thead>
            <tbody>
              {produtos.map((p, i) => {
                const pct = maxQtd > 0 ? (p.qtd / maxQtd) * 100 : 0
                return (
                  <tr key={p.produto_id} className={`${i !== 0 ? 'border-t border-gray-50' : ''} hover:bg-gray-50/50`}>
                    <td className="px-5 py-3">
                      <span className="text-sm font-bold text-gray-400">
                        {i < 3 ? MEDALS[i] : `#${i + 1}`}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                          <TrendingUp className="h-3 w-3 text-orange-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-900">{p.nome}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right text-sm font-bold text-gray-900">{p.qtd}</td>
                    <td className="px-5 py-3 text-right text-sm font-semibold text-gray-900">{formatCurrency(p.valor)}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center gap-2 justify-end">
                        <div className="w-16 bg-gray-100 rounded-full h-1.5">
                          <div className="bg-orange-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-gray-500 w-8">{Math.round(pct)}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
