import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ShoppingBag, UtensilsCrossed, Package, Users, Tag, CreditCard,
  ChefHat, DollarSign, Truck, Clock, Settings, LogOut, Menu, X,
  MessageSquare, MapPin, Star, BarChart3, Target, TrendingUp, Shield,
  Activity, Bell, Award,
} from 'lucide-react'
import { useAuthStore } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
  group: string
}

const NAV_ITEMS: NavItem[] = [
  // Visão Geral
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, group: 'Visão Geral' },
  { label: 'Pedidos', href: '/admin/pedidos', icon: ShoppingBag, group: 'Visão Geral' },
  { label: 'Alertas', href: '/admin/alertas', icon: Bell, group: 'Visão Geral' },
  // Vendas
  { label: 'Metas', href: '/admin/metas', icon: Target, group: 'Vendas' },
  { label: 'Mais Vendidos', href: '/admin/mais-vendidos', icon: TrendingUp, group: 'Vendas' },
  // Catálogo
  { label: 'Produtos', href: '/admin/produtos', icon: Package, group: 'Catálogo' },
  { label: 'Categorias', href: '/admin/categorias', icon: UtensilsCrossed, group: 'Catálogo' },
  { label: 'Adicionais', href: '/admin/adicionais', icon: Tag, group: 'Catálogo' },
  // Clientes
  { label: 'Clientes', href: '/admin/clientes', icon: Users, group: 'Clientes' },
  { label: 'Cupons', href: '/admin/cupons', icon: CreditCard, group: 'Clientes' },
  { label: 'Fidelidade', href: '/admin/fidelidade', icon: Star, group: 'Clientes' },
  // Marketing
  { label: 'Campanhas', href: '/admin/campanhas', icon: BarChart3, group: 'Marketing' },
  { label: 'WhatsApp Center', href: '/admin/whatsapp', icon: MessageSquare, group: 'Marketing' },
  // Equipe
  { label: 'Funcionários', href: '/admin/funcionarios', icon: Users, group: 'Equipe' },
  // Configurações
  { label: 'Locais de Entrega', href: '/admin/locais', icon: MapPin, group: 'Configurações' },
  { label: 'Horários', href: '/admin/horarios', icon: Clock, group: 'Configurações' },
  { label: 'Minha Loja', href: '/admin/loja', icon: Settings, group: 'Configurações' },
  // Governança
  { label: 'Permissões', href: '/admin/permissoes', icon: Shield, group: 'Governança' },
  { label: 'Logs de Auditoria', href: '/admin/logs', icon: Activity, group: 'Governança' },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { signOut, user } = useAuthStore()

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const groups = [...new Set(NAV_ITEMS.map(i => i.group))]

  const sidebar = (
    <div className="flex flex-col h-full bg-gray-900 text-white">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-800 shrink-0">
        <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center shrink-0">
          <UtensilsCrossed className="h-4 w-4 text-white" />
        </div>
        <span className="font-bold text-sm">Central de Sistemas</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-4 px-2">
        {groups.map(group => (
          <div key={group}>
            <p className="px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">{group}</p>
            {NAV_ITEMS.filter(i => i.group === group).map(item => {
              const active = item.href === '/admin'
                ? location.pathname === '/admin'
                : location.pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    active
                      ? 'bg-orange-500 text-white'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Atalhos externos */}
      <div className="border-t border-gray-800 px-2 py-2 space-y-0.5 shrink-0">
        {[
          { label: 'Cozinha', href: '/cozinha', icon: ChefHat },
          { label: 'Entregas', href: '/entregas', icon: Truck },
          { label: 'Financeiro', href: '/financeiro', icon: DollarSign },
          { label: 'Ponto', href: '/ponto', icon: Clock },
        ].map(item => (
          <Link key={item.href} to={item.href}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors">
            <item.icon className="h-4 w-4" /> {item.label}
          </Link>
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-800 p-3 space-y-0.5 shrink-0">
        <Link to="/hub" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors">
          <LayoutDashboard className="h-4 w-4" /> Voltar ao Hub
        </Link>
        <button onClick={handleSignOut}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-red-500/20 hover:text-red-400 transition-colors">
          <LogOut className="h-4 w-4" /> Sair
        </button>
        <p className="px-3 py-1 text-xs text-gray-600 truncate">{user?.email}</p>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar desktop */}
      <div className="hidden md:flex md:w-56 md:shrink-0 md:flex-col">{sidebar}</div>

      {/* Sidebar mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-56">{sidebar}</div>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar mobile */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-100">
          <button onClick={() => setSidebarOpen(true)} className="text-gray-500">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold text-gray-900">Admin</span>
          <button onClick={() => setSidebarOpen(false)} className="ml-auto text-gray-500">
            {sidebarOpen && <X className="h-5 w-5" />}
          </button>
        </div>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
