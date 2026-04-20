import { createBrowserRouter, RouterProvider, Navigate, Outlet } from 'react-router-dom'
import { AuthGuard } from '@/modules/auth/AuthGuard'
import { AppLayout } from '@/components/layouts/AppLayout'
import { LoginPage } from '@/modules/auth/LoginPage'
import { HubPage } from '@/modules/hub/HubPage'
import { CardapioPage } from '@/modules/cardapio/CardapioPage'
import { DashboardPage } from '@/modules/admin/DashboardPage'
import { PedidosPage } from '@/modules/admin/PedidosPage'
import { ProdutosPage } from '@/modules/admin/ProdutosPage'
import { CategoriasPage } from '@/modules/admin/CategoriasPage'
import { ClientesPage } from '@/modules/admin/ClientesPage'
import { CuponsPage } from '@/modules/admin/CuponsPage'
import { LojaPage } from '@/modules/admin/LojaPage'
import { CozinhaPage } from '@/modules/cozinha/CozinhaPage'
import { FinanceiroPage } from '@/modules/financeiro/FinanceiroPage'
import { DeliveryPage } from '@/modules/delivery/DeliveryPage'
import { PontoPage } from '@/modules/ponto/PontoPage'
import { AdicionaisPage } from '@/modules/admin/AdicionaisPage'
import { FuncionariosPage } from '@/modules/admin/FuncionariosPage'
import { LocaisEntregaPage } from '@/modules/admin/LocaisEntregaPage'
import { HorariosPage } from '@/modules/admin/HorariosPage'
import { MetasPage } from '@/modules/admin/MetasPage'
import { MaisVendidosPage } from '@/modules/admin/MaisVendidosPage'
import { CampanhasPage } from '@/modules/admin/CampanhasPage'
import { WhatsAppPage } from '@/modules/admin/WhatsAppPage'
import { PermissoesPage } from '@/modules/admin/PermissoesPage'
import { LogsPage } from '@/modules/admin/LogsPage'
import { AlertasPage } from '@/modules/admin/AlertasPage'
import { FidelidadePage } from '@/modules/admin/FidelidadePage'
import { LandingPage } from '@/modules/landing/LandingPage'

function AdminLayout() {
  return (
    <AuthGuard>
      <AppLayout>
        <Outlet />
      </AppLayout>
    </AuthGuard>
  )
}

const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/cardapio', element: <CardapioPage /> },
  { path: '/hub', element: <AuthGuard><HubPage /></AuthGuard> },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'pedidos', element: <PedidosPage /> },
      { path: 'produtos', element: <ProdutosPage /> },
      { path: 'categorias', element: <CategoriasPage /> },
      { path: 'adicionais', element: <AdicionaisPage /> },
      { path: 'clientes', element: <ClientesPage /> },
      { path: 'cupons', element: <CuponsPage /> },
      { path: 'funcionarios', element: <FuncionariosPage /> },
      { path: 'loja', element: <LojaPage /> },
      // Vendas
      { path: 'metas', element: <MetasPage /> },
      { path: 'mais-vendidos', element: <MaisVendidosPage /> },
      // Marketing
      { path: 'fidelidade', element: <FidelidadePage /> },
      { path: 'campanhas', element: <CampanhasPage /> },
      { path: 'whatsapp', element: <WhatsAppPage /> },
      // Operações
      { path: 'locais', element: <LocaisEntregaPage /> },
      { path: 'horarios', element: <HorariosPage /> },
      // Governança
      { path: 'permissoes', element: <PermissoesPage /> },
      { path: 'logs', element: <LogsPage /> },
      { path: 'alertas', element: <AlertasPage /> },
    ],
  },
  { path: '/cozinha', element: <AuthGuard><CozinhaPage /></AuthGuard> },
  { path: '/financeiro', element: <AuthGuard><FinanceiroPage /></AuthGuard> },
  { path: '/entregas', element: <AuthGuard><DeliveryPage /></AuthGuard> },
  { path: '/ponto', element: <PontoPage /> },
  { path: '*', element: <Navigate to="/cardapio" replace /> },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
