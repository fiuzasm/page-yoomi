import { useState } from 'react'
import { MessageSquare, Wifi, WifiOff, QrCode, Send, Plus, Edit2, Trash2, Zap, BarChart3, CheckCheck, Clock, X } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'

// ─── Conexão ────────────────────────────────────────────────────────────
function AbaConexao() {
  const [conectado, setConectado] = useState(false)
  const [loading, setLoading] = useState(false)

  function simularConexao() {
    setLoading(true)
    setTimeout(() => { setLoading(false); setConectado(true) }, 3000)
  }

  return (
    <div className="max-w-md mx-auto py-8 text-center space-y-6">
      <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto ${conectado ? 'bg-green-100' : 'bg-gray-100'}`}>
        {conectado ? <Wifi className="h-8 w-8 text-green-600" /> : <WifiOff className="h-8 w-8 text-gray-400" />}
      </div>
      <div>
        <h2 className="text-xl font-bold text-gray-900">{conectado ? 'WhatsApp Conectado' : 'Conectar WhatsApp'}</h2>
        <p className="text-sm text-gray-500 mt-1">
          {conectado ? 'Número ativo: +55 (11) 99999-9999' : 'Escaneie o QR Code com seu WhatsApp'}
        </p>
      </div>

      {!conectado && (
        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200">
          {loading ? (
            <div className="space-y-4">
              <div className="w-40 h-40 bg-white rounded-xl mx-auto flex items-center justify-center border border-gray-200 animate-pulse">
                <QrCode className="h-16 w-16 text-gray-300" />
              </div>
              <p className="text-sm text-gray-500 animate-pulse">Gerando QR Code...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-40 h-40 bg-white rounded-xl mx-auto flex items-center justify-center border border-gray-200">
                <div className="grid grid-cols-5 gap-0.5 p-2">
                  {Array.from({ length: 25 }).map((_, i) => (
                    <div key={i} className={`w-4 h-4 rounded-sm ${Math.random() > 0.5 ? 'bg-gray-900' : 'bg-white'}`} />
                  ))}
                </div>
              </div>
              <ol className="text-xs text-gray-500 text-left space-y-1 list-decimal list-inside">
                <li>Abra o WhatsApp no celular</li>
                <li>Toque em Menu → Dispositivos conectados</li>
                <li>Escaneie o código acima</li>
              </ol>
            </div>
          )}
        </div>
      )}

      {conectado ? (
        <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => setConectado(false)}>
          <X className="h-4 w-4" /> Desconectar
        </Button>
      ) : (
        <Button onClick={simularConexao} disabled={loading}>
          <QrCode className="h-4 w-4" /> {loading ? 'Aguardando...' : 'Gerar QR Code'}
        </Button>
      )}
    </div>
  )
}

// ─── Inbox ────────────────────────────────────────────────────────────
interface MsgChat { id: number; de: 'cliente' | 'loja'; texto: string; hora: string }
interface ContatoInbox { id: number; nome: string; telefone: string; ultimo: string; naoLidas: number }

const CONTATOS_MOCK: ContatoInbox[] = [
  { id: 1, nome: 'Maria Silva', telefone: '(11) 98765-4321', ultimo: 'Oi, meu pedido chegou!', naoLidas: 2 },
  { id: 2, nome: 'João Costa', telefone: '(11) 91234-5678', ultimo: 'Quando fica pronto?', naoLidas: 0 },
  { id: 3, nome: 'Ana Lima', telefone: '(21) 99876-5432', ultimo: 'Obrigada! 😊', naoLidas: 0 },
]

const MSGS_MOCK: MsgChat[] = [
  { id: 1, de: 'cliente', texto: 'Oi! Meu pedido #123 chegou errado.', hora: '14:30' },
  { id: 2, de: 'loja', texto: 'Olá Maria! Sinto muito pelo inconveniente. Pode me contar o que veio errado?', hora: '14:31' },
  { id: 3, de: 'cliente', texto: 'Pedi hambúrguer sem cebola mas veio com.', hora: '14:32' },
  { id: 4, de: 'loja', texto: 'Entendido! Vou acionar nossa equipe para enviar o correto o mais rápido possível. Deseja cancelar ou aguarda?', hora: '14:33' },
  { id: 5, de: 'cliente', texto: 'Oi, meu pedido chegou!', hora: '14:45' },
]

function AbaInbox() {
  const [selecionado, setSelecionado] = useState<ContatoInbox | null>(CONTATOS_MOCK[0])
  const [mensagem, setMensagem] = useState('')
  const [msgs, setMsgs] = useState<MsgChat[]>(MSGS_MOCK)

  function enviar() {
    if (!mensagem.trim()) return
    setMsgs(prev => [...prev, { id: Date.now(), de: 'loja', texto: mensagem, hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }])
    setMensagem('')
  }

  return (
    <div className="flex h-[calc(100vh-280px)] min-h-[400px] border border-gray-200 rounded-2xl overflow-hidden bg-white">
      {/* Lista */}
      <div className="w-72 shrink-0 border-r border-gray-100 overflow-y-auto">
        <div className="p-3 border-b border-gray-100">
          <Input placeholder="Buscar conversa..." className="text-sm" />
        </div>
        {CONTATOS_MOCK.map(c => (
          <button key={c.id} onClick={() => setSelecionado(c)}
            className={`w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-50 transition-colors ${selecionado?.id === c.id ? 'bg-orange-50' : ''}`}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-sm shrink-0">
                {c.nome.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between">
                  <p className="text-sm font-semibold text-gray-900 truncate">{c.nome}</p>
                  {c.naoLidas > 0 && <span className="text-xs bg-green-500 text-white rounded-full px-1.5 py-0.5 shrink-0">{c.naoLidas}</span>}
                </div>
                <p className="text-xs text-gray-400 truncate">{c.ultimo}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Chat */}
      <div className="flex-1 flex flex-col">
        {selecionado ? (
          <>
            <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-sm">
                {selecionado.nome.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">{selecionado.nome}</p>
                <p className="text-xs text-gray-400">{selecionado.telefone}</p>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {msgs.map(m => (
                <div key={m.id} className={`flex ${m.de === 'loja' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${m.de === 'loja' ? 'bg-green-500 text-white rounded-br-sm' : 'bg-white text-gray-800 shadow-sm rounded-bl-sm'}`}>
                    <p>{m.texto}</p>
                    <p className={`text-xs mt-1 text-right ${m.de === 'loja' ? 'text-green-100' : 'text-gray-400'}`}>{m.hora}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3 border-t border-gray-100 flex gap-2">
              <Input
                value={mensagem}
                onChange={e => setMensagem(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && enviar()}
                placeholder="Digite sua mensagem..."
                className="flex-1"
              />
              <Button onClick={enviar} disabled={!mensagem.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <MessageSquare className="h-10 w-10 mx-auto mb-2 text-gray-300" />
              <p>Selecione uma conversa</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Templates ────────────────────────────────────────────────────────
interface Template { id: number; nome: string; evento: string; mensagem: string; ativo: boolean }

const TEMPLATES_PADRAO: Template[] = [
  { id: 1, nome: 'Pedido Confirmado', evento: 'pedido_aceito', mensagem: 'Olá {nome}! Seu pedido #{numero} foi confirmado e está sendo preparado. Tempo estimado: {tempo} min. 🎉', ativo: true },
  { id: 2, nome: 'Saiu para Entrega', evento: 'saiu_entrega', mensagem: 'Boa notícia, {nome}! Seu pedido #{numero} saiu para entrega com {entregador}. Em breve chegará! 🛵', ativo: true },
  { id: 3, nome: 'Pedido Entregue', evento: 'entregue', mensagem: 'Pedido #{numero} entregue! Esperamos que goste. Avalie sua experiência: {link_avaliacao} ⭐', ativo: true },
  { id: 4, nome: 'Pedido Cancelado', evento: 'cancelado', mensagem: 'Infelizmente o pedido #{numero} foi cancelado. Motivo: {motivo}. Sentimos muito, {nome}!', ativo: false },
]

function AbaTemplates() {
  const [templates, setTemplates] = useState<Template[]>(TEMPLATES_PADRAO)
  const [editando, setEditando] = useState<Template | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">Templates enviados automaticamente por evento de pedido</p>
        <Button size="sm" onClick={() => setEditando({ id: Date.now(), nome: '', evento: 'pedido_aceito', mensagem: '', ativo: true })}>
          <Plus className="h-4 w-4" /> Novo Template
        </Button>
      </div>

      {templates.map(t => (
        <div key={t.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold text-gray-900">{t.nome}</span>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{t.evento}</span>
              </div>
              <p className="text-sm text-gray-500">{t.mensagem}</p>
              <p className="text-xs text-gray-400 mt-2">Variáveis: {'{nome}'}, {'{numero}'}, {'{tempo}'}, {'{entregador}'}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Switch checked={t.ativo} onCheckedChange={v => setTemplates(prev => prev.map(tp => tp.id === t.id ? { ...tp, ativo: v } : tp))} />
              <Button size="icon-sm" variant="ghost" onClick={() => setEditando(t)}><Edit2 className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        </div>
      ))}

      <Dialog open={!!editando} onOpenChange={() => setEditando(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editando?.id ? 'Editar Template' : 'Novo Template'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Nome</Label><Input value={editando?.nome ?? ''} onChange={e => setEditando(prev => prev ? { ...prev, nome: e.target.value } : prev)} /></div>
            <div>
              <Label>Mensagem</Label>
              <Textarea rows={4} value={editando?.mensagem ?? ''} onChange={e => setEditando(prev => prev ? { ...prev, mensagem: e.target.value } : prev)} />
              <p className="text-xs text-gray-400 mt-1">Use: {'{nome}'}, {'{numero}'}, {'{tempo}'}, {'{entregador}'}, {'{link_avaliacao}'}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>Cancelar</Button>
            <Button onClick={() => {
              if (editando) {
                setTemplates(prev => prev.some(t => t.id === editando.id) ? prev.map(t => t.id === editando.id ? editando : t) : [...prev, editando])
                setEditando(null)
              }
            }}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ─── Automações ────────────────────────────────────────────────────────
const GATILHOS = [
  { id: 'novo_pedido', label: 'Novo pedido recebido', desc: 'Notifica quando chega um pedido', ativo: true },
  { id: 'pedido_aceito', label: 'Pedido aceito', desc: 'Informa o cliente que o pedido foi aceito', ativo: true },
  { id: 'em_preparo', label: 'Pedido em preparo', desc: 'Notifica início do preparo', ativo: false },
  { id: 'pronto', label: 'Pedido pronto', desc: 'Avisa que saiu da cozinha', ativo: false },
  { id: 'saiu_entrega', label: 'Saiu para entrega', desc: 'Notifica despacho do entregador', ativo: true },
  { id: 'entregue', label: 'Pedido entregue', desc: 'Confirma entrega e pede avaliação', ativo: true },
  { id: 'cancelado', label: 'Pedido cancelado', desc: 'Informa cancelamento com motivo', ativo: true },
  { id: 'aniversario', label: 'Aniversário do cliente', desc: 'Parabeniza e envia cupom especial', ativo: false },
  { id: 'cliente_inativo', label: 'Cliente inativo (30 dias)', desc: 'Reengaja clientes que não pedem', ativo: false },
  { id: 'abandono_carrinho', label: 'Abandono de carrinho', desc: 'Lembra de finalizar o pedido', ativo: false },
  { id: 'avaliacao', label: 'Solicitar avaliação', desc: 'Pede avaliação após entrega', ativo: true },
  { id: 'cupom_expirando', label: 'Cupom expirando', desc: 'Avisa que o cupom vence em breve', ativo: false },
  { id: 'fidelidade_subiu', label: 'Nível de fidelidade subiu', desc: 'Celebra promoção de nível', ativo: false },
  { id: 'primeira_compra', label: 'Primeira compra', desc: 'Boas-vindas e cupom de retorno', ativo: true },
]

function AbaAutomacoes() {
  const [gatilhos, setGatilhos] = useState(GATILHOS)
  const ativos = gatilhos.filter(g => g.ativo).length

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{ativos} de {gatilhos.length} automações ativas</p>
        <Badge variant="secondary">{ativos} ativas</Badge>
      </div>
      <div className="grid gap-3">
        {gatilhos.map(g => (
          <div key={g.id} className={`bg-white rounded-xl border p-4 flex items-center gap-4 transition-colors ${g.ativo ? 'border-orange-200 bg-orange-50/30' : 'border-gray-100'}`}>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${g.ativo ? 'bg-orange-100' : 'bg-gray-100'}`}>
              <Zap className={`h-4 w-4 ${g.ativo ? 'text-orange-600' : 'text-gray-400'}`} />
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-900 text-sm">{g.label}</p>
              <p className="text-xs text-gray-400">{g.desc}</p>
            </div>
            <Switch
              checked={g.ativo}
              onCheckedChange={v => setGatilhos(prev => prev.map(ga => ga.id === g.id ? { ...ga, ativo: v } : ga))}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Analytics ────────────────────────────────────────────────────────
function AbaAnalytics() {
  const metricas = [
    { label: 'Mensagens enviadas', valor: '1.248', icone: Send, cor: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Taxa de entrega', valor: '98.2%', icone: CheckCheck, cor: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Tempo médio de resposta', valor: '4 min', icone: Clock, cor: 'text-orange-600', bg: 'bg-orange-100' },
    { label: 'Clientes ativos', valor: '342', icone: BarChart3, cor: 'text-purple-600', bg: 'bg-purple-100' },
  ]

  const automacoes = [
    { evento: 'Pedido aceito', enviados: 412, entregues: 408 },
    { evento: 'Saiu entrega', enviados: 389, entregues: 385 },
    { evento: 'Pedido entregue', enviados: 356, entregues: 350 },
    { evento: 'Solicitação avaliação', enviados: 356, entregues: 348 },
    { evento: 'Boas-vindas', enviados: 91, entregues: 91 },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {metricas.map(m => (
          <div key={m.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <div className={`w-8 h-8 ${m.bg} rounded-lg flex items-center justify-center mb-3`}>
              <m.icone className={`h-4 w-4 ${m.cor}`} />
            </div>
            <p className="text-xl font-bold text-gray-900">{m.valor}</p>
            <p className="text-xs text-gray-500 mt-0.5">{m.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">Performance por Automação</h3>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-50">
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500">Evento</th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Enviados</th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Entregues</th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Taxa</th>
            </tr>
          </thead>
          <tbody>
            {automacoes.map((a, i) => (
              <tr key={a.evento} className={`${i !== 0 ? 'border-t border-gray-50' : ''} hover:bg-gray-50/50`}>
                <td className="px-5 py-3 text-sm font-medium text-gray-900">{a.evento}</td>
                <td className="px-5 py-3 text-sm text-gray-600 text-right">{a.enviados}</td>
                <td className="px-5 py-3 text-sm text-gray-600 text-right">{a.entregues}</td>
                <td className="px-5 py-3 text-right">
                  <span className="text-xs font-bold text-green-600">{Math.round((a.entregues / a.enviados) * 100)}%</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Page principal ────────────────────────────────────────────────────
export function WhatsAppPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">WhatsApp Center</h1>
        <p className="text-sm text-gray-500">Gerencie sua comunicação via WhatsApp</p>
      </div>

      <Tabs defaultValue="conexao">
        <TabsList className="mb-4">
          <TabsTrigger value="conexao">📡 Conexão</TabsTrigger>
          <TabsTrigger value="inbox">💬 Inbox</TabsTrigger>
          <TabsTrigger value="templates">📝 Templates</TabsTrigger>
          <TabsTrigger value="automacoes">⚡ Automações</TabsTrigger>
          <TabsTrigger value="analytics">📊 Analytics</TabsTrigger>
        </TabsList>
        <TabsContent value="conexao"><AbaConexao /></TabsContent>
        <TabsContent value="inbox"><AbaInbox /></TabsContent>
        <TabsContent value="templates"><AbaTemplates /></TabsContent>
        <TabsContent value="automacoes"><AbaAutomacoes /></TabsContent>
        <TabsContent value="analytics"><AbaAnalytics /></TabsContent>
      </Tabs>
    </div>
  )
}
