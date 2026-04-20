import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, MapPin, Edit2, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { supabase } from '@/lib/supabase'
import { useLoja } from '@/hooks/useLoja'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'

const schema = z.object({
  tipo: z.enum(['bairro', 'cidade', 'raio']),
  nome: z.string().min(2, 'Nome obrigatório'),
  bairro: z.string().optional(),
  cidade: z.string().optional(),
  raio_km: z.number().min(0).optional(),
  taxa: z.number({ message: 'Taxa obrigatória' }).min(0),
  tempo_estimado_min: z.number().min(1),
  ativo: z.boolean(),
})
type Form = z.infer<typeof schema>

interface LocalEntrega {
  id: string
  tipo: string
  nome: string
  bairro?: string
  cidade?: string
  raio_km?: number
  taxa: number
  tempo_estimado_min: number
  ativo: boolean
}

export function LocaisEntregaPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [editando, setEditando] = useState<LocalEntrega | null>(null)
  const [deletando, setDeletando] = useState<LocalEntrega | null>(null)
  const [showForm, setShowForm] = useState(false)

  const { data: locais = [], isLoading } = useQuery<LocalEntrega[]>({
    queryKey: ['locais-entrega'],
    queryFn: async () => {
      const { data } = await supabase.from('locais_entrega').select('*').order('nome')
      return (data ?? []) as LocalEntrega[]
    },
  })

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { tipo: 'bairro', taxa: 0, tempo_estimado_min: 30, ativo: true },
  })
  const tipo = watch('tipo')

  function handleEdit(l: LocalEntrega) {
    setEditando(l)
    reset({ tipo: l.tipo as 'bairro' | 'cidade' | 'raio', nome: l.nome, bairro: l.bairro, cidade: l.cidade, raio_km: l.raio_km, taxa: l.taxa, tempo_estimado_min: l.tempo_estimado_min, ativo: l.ativo })
    setShowForm(true)
  }

  function handleClose() { setShowForm(false); setEditando(null); reset() }

  const salvar = useMutation({
    mutationFn: async (data: Form) => {
      if (editando) {
        const { error } = await supabase.from('locais_entrega').update(data).eq('id', editando.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('locais_entrega').insert({ ...data, loja_id: loja?.id })
        if (error) throw error
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['locais-entrega'] }); success('Local salvo!'); handleClose() },
    onError: () => showError('Erro ao salvar'),
  })

  const toggleAtivo = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { error } = await supabase.from('locais_entrega').update({ ativo }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['locais-entrega'] }),
    onError: () => showError('Erro ao atualizar'),
  })

  const deletar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('locais_entrega').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['locais-entrega'] }); setDeletando(null); success('Local removido') },
    onError: () => showError('Erro ao remover'),
  })

  if (isLoading) return <PageLoading />

  const ativos = locais.filter(l => l.ativo).length

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Locais de Entrega</h1>
          <p className="text-sm text-gray-500">{locais.length} regiões — {ativos} ativas</p>
        </div>
        <Button onClick={() => { reset(); setShowForm(true) }}><Plus className="h-4 w-4" /> Nova Região</Button>
      </div>

      {locais.length === 0 ? (
        <EmptyState icon={MapPin} title="Nenhuma região cadastrada" description="Configure os bairros ou regiões que você atende com as respectivas taxas" />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500">Região</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500">Tipo</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Taxa</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Tempo</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500">Status</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody>
              {locais.map((l, i) => (
                <tr key={l.id} className={`${i !== 0 ? 'border-t border-gray-50' : ''} hover:bg-gray-50/50`}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-orange-500 shrink-0" />
                      <span className="font-medium text-gray-900 text-sm">{l.nome}</span>
                    </div>
                    {l.bairro && <p className="text-xs text-gray-400 pl-6">{l.bairro}</p>}
                    {l.cidade && <p className="text-xs text-gray-400 pl-6">{l.cidade}</p>}
                    {l.raio_km && <p className="text-xs text-gray-400 pl-6">Raio: {l.raio_km} km</p>}
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 capitalize">{l.tipo}</span>
                  </td>
                  <td className="px-5 py-3 text-sm font-semibold text-gray-900 text-right">
                    {l.taxa === 0 ? <span className="text-green-600">Grátis</span> : formatCurrency(l.taxa)}
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-500 text-right">{l.tempo_estimado_min} min</td>
                  <td className="px-5 py-3 text-center">
                    <button onClick={() => toggleAtivo.mutate({ id: l.id, ativo: !l.ativo })}>
                      {l.ativo
                        ? <ToggleRight className="h-6 w-6 text-green-500 mx-auto" />
                        : <ToggleLeft className="h-6 w-6 text-gray-400 mx-auto" />}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-center">
                    <div className="flex gap-1 justify-center">
                      <Button size="icon-sm" variant="ghost" onClick={() => handleEdit(l)}><Edit2 className="h-4 w-4" /></Button>
                      <Button size="icon-sm" variant="ghost" onClick={() => setDeletando(l)} className="hover:text-red-600"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editando ? 'Editar Região' : 'Nova Região de Entrega'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(d => salvar.mutate(d))} className="space-y-4">
            <div>
              <Label>Tipo de região</Label>
              <Select value={tipo} onValueChange={v => setValue('tipo', v as 'bairro' | 'cidade' | 'raio')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bairro">Bairro</SelectItem>
                  <SelectItem value="cidade">Cidade</SelectItem>
                  <SelectItem value="raio">Raio (km)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Nome *</Label>
              <Input {...register('nome')} placeholder="Ex: Centro, Zona Sul..." />
              {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
            </div>
            {tipo === 'bairro' && (
              <div><Label>Bairro</Label><Input {...register('bairro')} placeholder="Nome do bairro" /></div>
            )}
            {(tipo === 'bairro' || tipo === 'cidade') && (
              <div><Label>Cidade</Label><Input {...register('cidade')} placeholder="Nome da cidade" /></div>
            )}
            {tipo === 'raio' && (
              <div>
                <Label>Raio (km)</Label>
                <Input type="number" step="0.1" {...register('raio_km', { valueAsNumber: true })} placeholder="Ex: 5" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Taxa de entrega (R$)</Label>
                <Input type="number" step="0.01" {...register('taxa', { valueAsNumber: true })} placeholder="0,00" />
                {errors.taxa && <p className="text-xs text-red-500 mt-1">{errors.taxa.message}</p>}
              </div>
              <div>
                <Label>Tempo estimado (min)</Label>
                <Input type="number" {...register('tempo_estimado_min', { valueAsNumber: true })} placeholder="30" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deletando}
        onOpenChange={() => setDeletando(null)}
        title={`Remover "${deletando?.nome}"?`}
        description="Esta região não ficará mais disponível para pedidos."
        variant="destructive"
        confirmLabel="Remover"
        onConfirm={() => deletando && deletar.mutate(deletando.id)}
        loading={deletar.isPending}
      />
    </div>
  )
}
