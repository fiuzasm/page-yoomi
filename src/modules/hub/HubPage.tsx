import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  UtensilsCrossed, ShoppingBag, ChefHat, DollarSign, Truck, Clock,
  Bell, LogOut, BarChart3, AlertCircle, CheckCircle, TrendingUp,
  Users, Plus, Eye, Package,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/hooks/useAuth'
import { useRealtime } from '@/hooks/useRealtime'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import type { MetricasDia } from '@/types'

interface ModuleCard {
  title: string
  description: string
  href: string
  icon: React.ElementType
  color: string
  bgColor: string
  badge?: number
  badgeColor?: string
}

function useMetricasDia() {
  return useQuery<MetricasDia>({
    queryKey: ['metricas-dia'],
    queryFn: async () => {
      const hoje = new Date()
      hoje.setHours(0, 0, 0, 0)
      const { data } = await supabase
        .from('pedidos')
        .select('total, status')
        .gte('created_at', hoje.toISOString())

      const pedidos = data ?? []
      const entregues = pedidos.filter(p => p.status === 'entregue')
      const faturamento = entregues.reduce((s: number, p: { total: number }) => s + (p.total ?? 0), 0)
      const total_pedidos = pedidos.length
      const ticket_medio = entregues.length > 0 ? faturamento / entregues.length : 0
      const pedidos_pendentes = pedidos.filter(p => ['pendente', 'aceito', 'em_preparo'].includes(p.status)).length

      return { faturamento, total_pedidos, ticket_medio, pedidos_pendentes }
    },
    refetchInterval: 30000,
    initialData: { faturamento: 0, total_pedidos: 0, ticket_medio: 0, pedidos_pendentes: 0 },
  })
}

export function HubPage() {
  const [now, setNow] = useState(new Date())
  const { user, signOut } = useAuthStore()
  const navigate = useNavigate()
  const { data: metricas } = useMetricasDia()

  // Atualiza relógio a cada segundo
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  // Realtime para métricas
  useRealtime({ table: 'pedidos', queryKey: ['metricas-dia'] })

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const modules: ModuleCard[] = [
    {
      title: 'Cardápio',
      description: 'Loja pública de pedidos',
      href: '/cardapio',
      icon: UtensilsCrossed,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
    {
      title: 'Admin',
      description: 'Painel administrativo',
      href: '/admin',
      icon: BarChart3,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Cozinha',
      description: 'Painel de produção',
      href: '/cozinha',
      icon: ChefHat,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      badge: metricas?.pedidos_pendentes ?? 0,
      badgeColor: 'bg-red-500',
    },
    {
      title: 'Financeiro',
      description: 'DRE, caixa e contas',
      href: '/financeiro',
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Entregas',
      description: 'Logística e entregadores',
      href: '/entregas',
      icon: Truck,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100',
    },
    {
      title: 'Ponto',
      description: 'Registro de funcionários',
      href: '/ponto',
      icon: Clock,
      color: 'text-amber-600',
      bgColor: 'bg-amber-100',
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center">
              <UtensilsCrossed className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900 text-sm">Central de Sistemas</h1>
              <p className="text-xs text-gray-500 capitalize">
                {format(now, "EEEE, dd 'de' MMMM", { locale: ptBR })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-xl font-bold text-gray-900 tabular-nums">
                {format(now, 'HH:mm:ss')}
              </p>
              <p className="text-xs text-gray-400">{user?.email}</p>
            </div>

            <button
              onClick={handleSignOut}
              className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
              title="Sair"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Métricas do dia */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Hoje em tempo real</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricaTile
              label="Faturamento"
              value={formatCurrency(metricas?.faturamento ?? 0)}
              icon={TrendingUp}
              color="text-green-600"
              bg="bg-green-50"
            />
            <MetricaTile
              label="Pedidos"
              value={String(metricas?.total_pedidos ?? 0)}
              icon={ShoppingBag}
              color="text-blue-600"
              bg="bg-blue-50"
            />
            <MetricaTile
              label="Ticket Médio"
              value={formatCurrency(metricas?.ticket_medio ?? 0)}
              icon={BarChart3}
              color="text-purple-600"
              bg="bg-purple-50"
            />
            <MetricaTile
              label="Pendentes"
              value={String(metricas?.pedidos_pendentes ?? 0)}
              icon={AlertCircle}
              color={metricas?.pedidos_pendentes ? 'text-red-600' : 'text-gray-400'}
              bg={metricas?.pedidos_pendentes ? 'bg-red-50' : 'bg-gray-50'}
              pulse={!!metricas?.pedidos_pendentes}
            />
          </div>
        </section>

        {/* Grid de módulos */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Módulos</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {modules.map(mod => (
              <Link
                key={mod.href}
                to={mod.href}
                className="group bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-lg hover:border-orange-200 transition-all duration-200 relative overflow-hidden"
              >
                {/* Badge */}
                {!!mod.badge && (
                  <span className={`absolute top-3 right-3 ${mod.badgeColor ?? 'bg-orange-500'} text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center animate-pulse-badge`}>
                    {mod.badge > 99 ? '99+' : mod.badge}
                  </span>
                )}

                <div className={`inline-flex p-3 rounded-xl ${mod.bgColor} mb-3`}>
                  <mod.icon className={`h-6 w-6 ${mod.color}`} />
                </div>

                <h3 className="font-bold text-gray-900 text-base group-hover:text-orange-600 transition-colors">
                  {mod.title}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">{mod.description}</p>

                <div className="flex items-center gap-1 mt-3">
                  <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                  <span className="text-xs text-gray-400">Ativo</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Atalhos rápidos */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Atalhos rápidos</h2>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/admin/pedidos"
              className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-orange-600 transition-colors shadow-sm"
            >
              <Eye className="h-4 w-4" />
              Ver Pedidos Pendentes
            </Link>
            <Link
              to="/admin/produtos"
              className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Package className="h-4 w-4" />
              Gerenciar Produtos
            </Link>
            <Link
              to="/financeiro"
              className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors shadow-sm"
            >
              <DollarSign className="h-4 w-4" />
              Abrir Caixa
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}

function MetricaTile({
  label,
  value,
  icon: Icon,
  color,
  bg,
  pulse,
}: {
  label: string
  value: string
  icon: React.ElementType
  color: string
  bg: string
  pulse?: boolean
}) {
  return (
    <div className={`rounded-xl ${bg} border border-white p-4 flex items-center gap-3`}>
      <div className={`p-2 rounded-lg bg-white/60 ${pulse ? 'animate-pulse' : ''}`}>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className={`text-lg font-bold ${color}`}>{value}</p>
      </div>
    </div>
  )
}
