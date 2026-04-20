import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Star, Award, TrendingUp, Users, Gift } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'

const NIVEIS = [
  { id: 'bronze', label: 'Bronze', cor: 'text-amber-700', bg: 'bg-amber-100', icon: '🥉', min: 0, max: 10, pontosPorReal: 1 },
  { id: 'prata', label: 'Prata', cor: 'text-gray-600', bg: 'bg-gray-100', icon: '🥈', min: 11, max: 30, pontosPorReal: 1.5 },
  { id: 'ouro', label: 'Ouro', cor: 'text-yellow-700', bg: 'bg-yellow-100', icon: '🥇', min: 31, max: 999, pontosPorReal: 2 },
]

interface ClienteStats {
  nivel: string
  count: number
  total_gasto: number
  total_pontos: number
}

export function FidelidadePage() {
  const { success } = useToast()
  const [programaAtivo, setProgramaAtivo] = useState(true)
  const [pontosParaResgate, setPontosParaResgate] = useState('100')
  const [valorResgate, setValorResgate] = useState('5')
  const [editando, setEditando] = useState(false)

  const { data: stats = [], isLoading } = useQuery<ClienteStats[]>({
    queryKey: ['fidelidade-stats'],
    queryFn: async () => {
      const { data } = await supabase
        .from('clientes')
        .select('nivel_fidelidade, total_gasto, pontos_fidelidade')
      const clientes = (data ?? []) as { nivel_fidelidade: string; total_gasto: number; pontos_fidelidade: number }[]

      const agrupado: Record<string, ClienteStats> = {}
      clientes.forEach(c => {
        if (!agrupado[c.nivel_fidelidade]) agrupado[c.nivel_fidelidade] = { nivel: c.nivel_fidelidade, count: 0, total_gasto: 0, total_pontos: 0 }
        agrupado[c.nivel_fidelidade].count++
        agrupado[c.nivel_fidelidade].total_gasto += c.total_gasto
        agrupado[c.nivel_fidelidade].total_pontos += c.pontos_fidelidade
      })

      return Object.values(agrupado)
    },
  })

  if (isLoading) return <PageLoading />

  const totalClientes = stats.reduce((s, c) => s + c.count, 0)
  const totalPontos = stats.reduce((s, c) => s + c.total_pontos, 0)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Programa de Fidelidade</h1>
          <p className="text-sm text-gray-500">{totalClientes} clientes participando</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600">Programa {programaAtivo ? 'ativo' : 'inativo'}</span>
          <Switch checked={programaAtivo} onCheckedChange={setProgramaAtivo} />
        </div>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center"><Users className="h-4 w-4 text-orange-600" /></div>
            <p className="text-sm text-gray-500">Participantes</p>
          </div>
          <p className="text-2xl font-bold text-gray-900">{totalClientes}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center"><Star className="h-4 w-4 text-purple-600" /></div>
            <p className="text-sm text-gray-500">Total de pontos</p>
          </div>
          <p className="text-2xl font-bold text-gray-900">{totalPontos.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center"><Gift className="h-4 w-4 text-green-600" /></div>
            <p className="text-sm text-gray-500">Resgates possíveis</p>
          </div>
          <p className="text-2xl font-bold text-gray-900">{Math.floor(totalPontos / parseInt(pontosParaResgate || '100'))}</p>
        </div>
      </div>

      {/* Níveis */}
      <div>
        <h2 className="font-semibold text-gray-900 mb-4">Distribuição por Nível</h2>
        <div className="grid grid-cols-3 gap-4">
          {NIVEIS.map(n => {
            const stat = stats.find(s => s.nivel === n.id)
            return (
              <div key={n.id} className={`rounded-2xl border-2 p-5 ${n.bg} border-transparent`}>
                <div className="text-3xl mb-2">{n.icon}</div>
                <p className={`font-bold text-lg ${n.cor}`}>{n.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat?.count ?? 0}</p>
                <p className="text-xs text-gray-500">clientes</p>
                <div className="mt-3 pt-3 border-t border-black/10 text-xs text-gray-600">
                  <p>{stat ? formatCurrency(stat.total_gasto) : 'R$ 0,00'} em compras</p>
                  <p className="mt-0.5">{n.pontosPorReal}x pontos por R$1</p>
                  <p className="mt-0.5">{n.min === 0 ? 'Inicial' : `${n.min}+ pedidos`}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Regras */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Regras do Programa</h2>
          <Button size="sm" variant={editando ? 'default' : 'outline'} onClick={() => { if (editando) success('Configurações salvas!'); setEditando(!editando) }}>
            {editando ? 'Salvar' : 'Editar'}
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <Label>Pontos necessários para resgate</Label>
              <Input
                type="number"
                value={pontosParaResgate}
                onChange={e => setPontosParaResgate(e.target.value)}
                disabled={!editando}
                className="mt-1"
              />
              <p className="text-xs text-gray-400 mt-1">Quantidade mínima de pontos para realizar um resgate</p>
            </div>
            <div>
              <Label>Valor do resgate (R$)</Label>
              <Input
                type="number"
                step="0.50"
                value={valorResgate}
                onChange={e => setValorResgate(e.target.value)}
                disabled={!editando}
                className="mt-1"
              />
              <p className="text-xs text-gray-400 mt-1">Desconto concedido ao resgatar os pontos</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Progressão de Nível</h3>
              <div className="space-y-2">
                {NIVEIS.map(n => (
                  <div key={n.id} className={`flex items-center gap-3 px-3 py-2 rounded-lg ${n.bg}`}>
                    <span>{n.icon}</span>
                    <span className={`text-sm font-medium ${n.cor}`}>{n.label}</span>
                    <span className="text-xs text-gray-500 ml-auto">
                      {n.min === 0 ? '0–10 pedidos' : n.max === 999 ? '31+ pedidos' : `${n.min}–${n.max} pedidos`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-orange-50 rounded-xl p-3">
              <p className="text-xs font-medium text-orange-700">💡 Equivalência atual</p>
              <p className="text-xs text-orange-600 mt-1">
                {pontosParaResgate || 100} pontos = R$ {valorResgate || 5} de desconto
                <br />
                1 ponto a cada R$ 1,00 gasto (Bronze)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
