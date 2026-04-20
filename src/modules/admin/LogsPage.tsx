import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Activity, Search, Filter, Download } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageLoading } from '@/components/shared/LoadingSpinner'

interface LogEntry {
  id: string
  usuario: string
  acao: string
  modulo: string
  detalhes: string
  ip: string
  timestamp: string
  nivel: 'info' | 'warning' | 'error'
}

// Logs simulados — em produção seriam salvos no banco
function gerarLogs(): LogEntry[] {
  const acoes = [
    { acao: 'Pedido aceito', modulo: 'Pedidos', nivel: 'info' as const, det: 'Pedido #142 aceito com tempo estimado de 35 min' },
    { acao: 'Produto criado', modulo: 'Produtos', nivel: 'info' as const, det: 'Produto "X-Burguer Especial" adicionado ao cardápio' },
    { acao: 'Pedido cancelado', modulo: 'Pedidos', nivel: 'warning' as const, det: 'Pedido #139 cancelado. Motivo: Ingrediente indisponível' },
    { acao: 'Categoria editada', modulo: 'Cardápio', nivel: 'info' as const, det: 'Categoria "Lanches" renomeada para "Hambúrgueres"' },
    { acao: 'Usuário logado', modulo: 'Auth', nivel: 'info' as const, det: 'Login via email/senha bem-sucedido' },
    { acao: 'Preço alterado', modulo: 'Produtos', nivel: 'warning' as const, det: 'Preço do X-Burguer alterado de R$22,00 para R$25,00' },
    { acao: 'Cupom criado', modulo: 'Cupons', nivel: 'info' as const, det: 'Cupom PROMO10 criado com 10% de desconto' },
    { acao: 'Cliente bloqueado', modulo: 'Clientes', nivel: 'warning' as const, det: 'Cliente João Silva bloqueado por mau comportamento' },
    { acao: 'Caixa aberto', modulo: 'Financeiro', nivel: 'info' as const, det: 'Caixa aberto com saldo inicial de R$200,00' },
    { acao: 'Tentativa de acesso negada', modulo: 'Auth', nivel: 'error' as const, det: 'Tentativa de acesso a módulo sem permissão: Permissões' },
    { acao: 'Funcionário cadastrado', modulo: 'RH', nivel: 'info' as const, det: 'Funcionário "Ana Lima" cadastrado — Cargo: Atendente' },
    { acao: 'Horário atualizado', modulo: 'Configurações', nivel: 'info' as const, det: 'Horário de domingo alterado para Fechado' },
    { acao: 'Entregador adicionado', modulo: 'Entregas', nivel: 'info' as const, det: 'Entregador Carlos Bike cadastrado' },
    { acao: 'Taxa de entrega alterada', modulo: 'Configurações', nivel: 'warning' as const, det: 'Taxa do bairro Centro alterada de R$5 para R$7' },
    { acao: 'Campanha enviada', modulo: 'Marketing', nivel: 'info' as const, det: 'Campanha "Promoção Fim de Semana" enviada para 342 clientes' },
  ]

  return Array.from({ length: 50 }, (_, i) => {
    const base = acoes[i % acoes.length]
    const d = new Date()
    d.setMinutes(d.getMinutes() - i * 7)
    return {
      id: `log-${i}`,
      usuario: i % 5 === 0 ? 'gerente@email.com' : 'trandsmidia@gmail.com',
      acao: base.acao,
      modulo: base.modulo,
      nivel: base.nivel,
      detalhes: base.det,
      ip: `192.168.1.${(i % 20) + 100}`,
      timestamp: d.toISOString(),
    } as LogEntry
  })
}

const NIVEL_COLORS: Record<string, string> = {
  info: 'bg-blue-100 text-blue-700',
  warning: 'bg-yellow-100 text-yellow-700',
  error: 'bg-red-100 text-red-700',
}

const NIVEL_LABELS: Record<string, string> = {
  info: 'Info',
  warning: 'Aviso',
  error: 'Erro',
}

export function LogsPage() {
  const [search, setSearch] = useState('')
  const [filtroNivel, setFiltroNivel] = useState<string>('todos')
  const [filtroModulo, setFiltroModulo] = useState<string>('todos')

  const { data: logs = [], isLoading } = useQuery<LogEntry[]>({
    queryKey: ['logs-auditoria'],
    queryFn: async () => gerarLogs(),
    staleTime: 30000,
  })

  const modulos = [...new Set(logs.map(l => l.modulo))]

  const filtrados = logs.filter(l => {
    if (filtroNivel !== 'todos' && l.nivel !== filtroNivel) return false
    if (filtroModulo !== 'todos' && l.modulo !== filtroModulo) return false
    if (search && !l.acao.toLowerCase().includes(search.toLowerCase()) && !l.detalhes.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  function exportarCSV() {
    const csv = ['ID,Usuário,Ação,Módulo,Detalhes,IP,Data'].concat(
      filtrados.map(l => `${l.id},${l.usuario},"${l.acao}",${l.modulo},"${l.detalhes}",${l.ip},${l.timestamp}`)
    ).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'logs_auditoria.csv'; a.click()
  }

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Logs de Auditoria</h1>
          <p className="text-sm text-gray-500">{filtrados.length} registros encontrados</p>
        </div>
        <Button variant="outline" onClick={exportarCSV}><Download className="h-4 w-4" /> Exportar CSV</Button>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Buscar ação ou detalhe..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filtroNivel} onValueChange={setFiltroNivel}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos níveis</SelectItem>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="warning">Aviso</SelectItem>
            <SelectItem value="error">Erro</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filtroModulo} onValueChange={setFiltroModulo}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos módulos</SelectItem>
            {modulos.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Stats rápidas */}
      <div className="flex gap-3 flex-wrap">
        {['info', 'warning', 'error'].map(n => (
          <div key={n} className={`px-3 py-1.5 rounded-lg text-xs font-medium ${NIVEL_COLORS[n]}`}>
            {NIVEL_LABELS[n]}: {logs.filter(l => l.nivel === n).length}
          </div>
        ))}
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {filtrados.length === 0 ? (
          <div className="p-12 text-center">
            <Activity className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">Nenhum log encontrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Data/Hora</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Ação</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 hidden md:table-cell">Módulo</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 hidden lg:table-cell">Usuário</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">Nível</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.slice(0, 100).map((l, i) => (
                  <tr key={l.id} className={`${i !== 0 ? 'border-t border-gray-50' : ''} hover:bg-gray-50/50`} title={l.detalhes}>
                    <td className="px-4 py-3 text-xs text-gray-500 tabular-nums whitespace-nowrap">
                      {format(new Date(l.timestamp), 'dd/MM HH:mm:ss', { locale: ptBR })}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">{l.acao}</p>
                      <p className="text-xs text-gray-400 truncate max-w-xs">{l.detalhes}</p>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{l.modulo}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 hidden lg:table-cell truncate max-w-[140px]">{l.usuario}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${NIVEL_COLORS[l.nivel]}`}>{NIVEL_LABELS[l.nivel]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
