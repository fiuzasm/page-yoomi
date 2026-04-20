import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Megaphone, Edit2, Trash2, Send, Clock, CheckCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { supabase } from '@/lib/supabase'
import { useLoja } from '@/hooks/useLoja'
import { formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'

const schema = z.object({
  nome: z.string().min(2, 'Nome obrigatório'),
  tipo: z.enum(['whatsapp', 'sms', 'email', 'push']),
  mensagem: z.string().min(10, 'Mensagem muito curta'),
  segmento: z.enum(['todos', 'bronze', 'prata', 'ouro', 'inativos']),
  agendado_para: z.string().optional(),
})
type Form = z.infer<typeof schema>

interface Campanha {
  id: string
  nome: string
  tipo: string
  mensagem: string
  segmento: string
  status: string
  agendado_para?: string
  enviado_em?: string
  total_enviados: number
  created_at: string
}

const STATUS_COLORS: Record<string, string> = {
  rascunho: 'bg-gray-100 text-gray-600',
  agendada: 'bg-blue-100 text-blue-700',
  enviada: 'bg-green-100 text-green-700',
  cancelada: 'bg-red-100 text-red-700',
}

const STATUS_LABELS: Record<string, string> = {
  rascunho: 'Rascunho',
  agendada: 'Agendada',
  enviada: 'Enviada',
  cancelada: 'Cancelada',
}

const TIPO_ICONS: Record<string, string> = {
  whatsapp: '💬',
  sms: '📱',
  email: '📧',
  push: '🔔',
}

const SEGMENTO_LABELS: Record<string, string> = {
  todos: 'Todos os clientes',
  bronze: 'Nível Bronze',
  prata: 'Nível Prata',
  ouro: 'Nível Ouro',
  inativos: 'Clientes inativos',
}

export function CampanhasPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [showForm, setShowForm] = useState(false)
  const [editando, setEditando] = useState<Campanha | null>(null)
  const [deletando, setDeletando] = useState<Campanha | null>(null)

  const { data: campanhas = [], isLoading } = useQuery<Campanha[]>({
    queryKey: ['campanhas'],
    queryFn: async () => {
      const { data } = await supabase.from('campanhas').select('*').order('created_at', { ascending: false })
      return (data ?? []) as Campanha[]
    },
  })

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { tipo: 'whatsapp', segmento: 'todos' },
  })
  const tipo = watch('tipo')
  const segmento = watch('segmento')

  function handleEdit(c: Campanha) {
    setEditando(c)
    reset({ nome: c.nome, tipo: c.tipo as 'whatsapp' | 'sms' | 'email' | 'push', mensagem: c.mensagem, segmento: c.segmento as 'todos' | 'bronze' | 'prata' | 'ouro' | 'inativos', agendado_para: c.agendado_para?.split('T')[0] })
    setShowForm(true)
  }

  function handleClose() { setShowForm(false); setEditando(null); reset() }

  const salvar = useMutation({
    mutationFn: async (data: Form) => {
      const payload = { ...data, agendado_para: data.agendado_para ? new Date(data.agendado_para).toISOString() : null, status: data.agendado_para ? 'agendada' : 'rascunho' }
      if (editando) {
        const { error } = await supabase.from('campanhas').update(payload).eq('id', editando.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('campanhas').insert({ ...payload, loja_id: loja?.id })
        if (error) throw error
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['campanhas'] }); success('Campanha salva!'); handleClose() },
    onError: () => showError('Erro ao salvar'),
  })

  const enviarAgora = useMutation({
    mutationFn: async (id: string) => {
      // Simulação de envio
      const { error } = await supabase.from('campanhas').update({
        status: 'enviada',
        enviado_em: new Date().toISOString(),
        total_enviados: Math.floor(Math.random() * 200) + 50,
      }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['campanhas'] }); success('Campanha enviada!') },
    onError: () => showError('Erro ao enviar'),
  })

  const deletar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('campanhas').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['campanhas'] }); setDeletando(null); success('Campanha removida') },
    onError: () => showError('Erro ao remover'),
  })

  if (isLoading) return <PageLoading />

  const stats = {
    total: campanhas.length,
    enviadas: campanhas.filter(c => c.status === 'enviada').length,
    agendadas: campanhas.filter(c => c.status === 'agendada').length,
    alcance: campanhas.filter(c => c.status === 'enviada').reduce((s, c) => s + c.total_enviados, 0),
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campanhas</h1>
          <p className="text-sm text-gray-500">{stats.total} campanhas — {stats.enviadas} enviadas</p>
        </div>
        <Button onClick={() => { reset(); setShowForm(true) }}><Plus className="h-4 w-4" /> Nova Campanha</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total', value: stats.total, icon: '📋' },
          { label: 'Enviadas', value: stats.enviadas, icon: '✅' },
          { label: 'Agendadas', value: stats.agendadas, icon: '🕐' },
          { label: 'Alcance total', value: stats.alcance.toLocaleString(), icon: '👥' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <p className="text-2xl mb-1">{s.icon}</p>
            <p className="text-xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {campanhas.length === 0 ? (
        <EmptyState icon={Megaphone} title="Nenhuma campanha criada" description="Crie campanhas para engajar seus clientes via WhatsApp, SMS ou email" />
      ) : (
        <div className="space-y-3">
          {campanhas.map(c => (
            <div key={c.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className="text-2xl shrink-0">{TIPO_ICONS[c.tipo] ?? '📣'}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-900">{c.nome}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[c.status] ?? 'bg-gray-100'}`}>
                        {STATUS_LABELS[c.status] ?? c.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{c.mensagem}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                      <span>👥 {SEGMENTO_LABELS[c.segmento] ?? c.segmento}</span>
                      {c.agendado_para && <span><Clock className="h-3 w-3 inline mr-1" />{formatDate(c.agendado_para)}</span>}
                      {c.enviado_em && <span><CheckCircle className="h-3 w-3 inline mr-1 text-green-500" />{c.total_enviados} enviados</span>}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  {c.status === 'rascunho' && (
                    <Button size="sm" onClick={() => enviarAgora.mutate(c.id)} disabled={enviarAgora.isPending}>
                      <Send className="h-3.5 w-3.5" /> Enviar
                    </Button>
                  )}
                  {c.status !== 'enviada' && (
                    <Button size="icon-sm" variant="ghost" onClick={() => handleEdit(c)}><Edit2 className="h-4 w-4" /></Button>
                  )}
                  <Button size="icon-sm" variant="ghost" onClick={() => setDeletando(c)} className="hover:text-red-600"><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editando ? 'Editar Campanha' : 'Nova Campanha'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(d => salvar.mutate(d))} className="space-y-4">
            <div>
              <Label>Nome da campanha *</Label>
              <Input {...register('nome')} placeholder="Ex: Promoção de Natal" />
              {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Canal</Label>
                <Select value={tipo} onValueChange={v => setValue('tipo', v as 'whatsapp' | 'sms' | 'email' | 'push')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whatsapp">💬 WhatsApp</SelectItem>
                    <SelectItem value="sms">📱 SMS</SelectItem>
                    <SelectItem value="email">📧 Email</SelectItem>
                    <SelectItem value="push">🔔 Push</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Segmento</Label>
                <Select value={segmento} onValueChange={v => setValue('segmento', v as 'todos' | 'bronze' | 'prata' | 'ouro' | 'inativos')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="bronze">Bronze</SelectItem>
                    <SelectItem value="prata">Prata</SelectItem>
                    <SelectItem value="ouro">Ouro</SelectItem>
                    <SelectItem value="inativos">Inativos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Mensagem *</Label>
              <Textarea {...register('mensagem')} rows={4} placeholder="Olá {nome}! Temos uma oferta especial para você..." />
              <p className="text-xs text-gray-400 mt-1">Variáveis: {'{nome}'}, {'{codigo_cupom}'}, {'{link}'}</p>
              {errors.mensagem && <p className="text-xs text-red-500 mt-1">{errors.mensagem.message}</p>}
            </div>
            <div>
              <Label>Agendar envio (opcional)</Label>
              <Input type="date" {...register('agendado_para')} min={new Date().toISOString().split('T')[0]} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
              <Button type="submit" disabled={isSubmitting}>Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deletando}
        onOpenChange={() => setDeletando(null)}
        title={`Remover campanha "${deletando?.nome}"?`}
        description="Esta ação não pode ser desfeita."
        variant="destructive"
        confirmLabel="Remover"
        onConfirm={() => deletando && deletar.mutate(deletando.id)}
        loading={deletar.isPending}
      />
    </div>
  )
}
