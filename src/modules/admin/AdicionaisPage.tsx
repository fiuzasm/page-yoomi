import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, ChevronDown, ChevronUp, Tag } from 'lucide-react'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { GrupoAdicional } from '@/types'
import { useLoja } from '@/hooks/useLoja'

const grupoSchema = z.object({
  nome: z.string().min(2),
  obrigatorio: z.boolean(),
  min_escolhas: z.number().min(0),
  max_escolhas: z.number().min(1),
})
type GrupoForm = z.infer<typeof grupoSchema>

const itemSchema = z.object({
  nome: z.string().min(2),
  preco: z.number().min(0),
})
type ItemForm = z.infer<typeof itemSchema>

export function AdicionaisPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [expandido, setExpandido] = useState<string | null>(null)
  const [showGrupoForm, setShowGrupoForm] = useState(false)
  const [showItemForm, setShowItemForm] = useState<string | null>(null)
  const [editandoGrupo, setEditandoGrupo] = useState<GrupoAdicional | null>(null)

  const { data: grupos = [], isLoading } = useQuery<GrupoAdicional[]>({
    queryKey: ['grupos-adicionais'],
    queryFn: async () => {
      const { data } = await supabase
        .from('grupos_adicionais')
        .select('*, itens:itens_adicionais(*)')
        .order('ordem')
      return (data ?? []) as GrupoAdicional[]
    },
  })

  const {
    register: regGrupo,
    handleSubmit: hsGrupo,
    reset: resetGrupo,
    setValue: svGrupo,
    watch: wGrupo,
    formState: { isSubmitting: sGrupo },
  } = useForm<GrupoForm>({
    resolver: zodResolver(grupoSchema),
    defaultValues: { obrigatorio: false, min_escolhas: 0, max_escolhas: 1 },
  })

  const {
    register: regItem,
    handleSubmit: hsItem,
    reset: resetItem,
    formState: { isSubmitting: sItem },
  } = useForm<ItemForm>({
    resolver: zodResolver(itemSchema),
    defaultValues: { preco: 0 },
  })

  const salvarGrupo = useMutation({
    mutationFn: async (data: GrupoForm) => {
      if (editandoGrupo) {
        await supabase.from('grupos_adicionais').update(data).eq('id', editandoGrupo.id)
      } else {
        await supabase.from('grupos_adicionais').insert({ ...data, loja_id: loja?.id, ordem: grupos.length })
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grupos-adicionais'] })
      success('Grupo salvo!')
      setShowGrupoForm(false)
      resetGrupo()
      setEditandoGrupo(null)
    },
    onError: () => showError('Erro ao salvar'),
  })

  const salvarItem = useMutation({
    mutationFn: async ({ grupoId, data }: { grupoId: string; data: ItemForm }) => {
      await supabase.from('itens_adicionais').insert({ ...data, grupo_id: grupoId, ordem: 0 })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grupos-adicionais'] })
      success('Item adicionado!')
      setShowItemForm(null)
      resetItem()
    },
    onError: () => showError('Erro ao salvar'),
  })

  const deletarItem = useMutation({
    mutationFn: async (id: string) => { await supabase.from('itens_adicionais').delete().eq('id', id) },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['grupos-adicionais'] }); success('Item removido') },
  })

  const obrigatorio = wGrupo('obrigatorio')

  const onSubmitGrupo: SubmitHandler<GrupoForm> = (data) => salvarGrupo.mutate(data)
  const onSubmitItem: SubmitHandler<ItemForm> = (data) => {
    if (showItemForm) salvarItem.mutate({ grupoId: showItemForm, data })
  }

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Adicionais</h1>
          <p className="text-sm text-gray-500">Grupos e itens de personalização</p>
        </div>
        <Button onClick={() => { resetGrupo(); setShowGrupoForm(true) }}>
          <Plus className="h-4 w-4" /> Novo Grupo
        </Button>
      </div>

      {grupos.length === 0 ? (
        <EmptyState icon={Tag} title="Nenhum grupo de adicionais" description="Crie grupos para personalização dos produtos" />
      ) : (
        <div className="space-y-4">
          {grupos.map(grupo => (
            <div key={grupo.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div
                className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => setExpandido(expandido === grupo.id ? null : grupo.id)}
              >
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">{grupo.nome}</p>
                  <p className="text-xs text-gray-400">
                    {grupo.obrigatorio ? 'Obrigatório' : 'Opcional'} •
                    Máx: {grupo.max_escolhas} • {(grupo.itens ?? []).length} iten{(grupo.itens ?? []).length !== 1 ? 's' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={e => { e.stopPropagation(); setEditandoGrupo(grupo); resetGrupo({ nome: grupo.nome, obrigatorio: grupo.obrigatorio, min_escolhas: grupo.min_escolhas, max_escolhas: grupo.max_escolhas }); setShowGrupoForm(true) }}
                    className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  {expandido === grupo.id ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
                </div>
              </div>

              {expandido === grupo.id && (
                <div className="border-t border-gray-100 p-4 space-y-2">
                  {(grupo.itens ?? []).map(item => (
                    <div key={item.id} className="flex items-center gap-3 py-2">
                      <div className="flex-1">
                        <span className="text-sm text-gray-700">{item.nome}</span>
                        {item.preco > 0 && <span className="text-xs text-gray-400 ml-2">+{formatCurrency(item.preco)}</span>}
                      </div>
                      <button onClick={() => deletarItem.mutate(item.id)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  <Button size="sm" variant="outline" onClick={() => { resetItem(); setShowItemForm(grupo.id) }} className="mt-2">
                    <Plus className="h-3.5 w-3.5" /> Adicionar item
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal grupo */}
      <Dialog open={showGrupoForm} onOpenChange={() => { setShowGrupoForm(false); setEditandoGrupo(null); resetGrupo() }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editandoGrupo ? 'Editar Grupo' : 'Novo Grupo de Adicionais'}</DialogTitle></DialogHeader>
          <form onSubmit={hsGrupo(onSubmitGrupo)} className="space-y-4">
            <div><Label>Nome *</Label><Input {...regGrupo('nome')} placeholder="Ex: Molhos" /></div>
            <div className="flex items-center justify-between">
              <Label>Obrigatório?</Label>
              <Switch checked={obrigatorio} onCheckedChange={v => svGrupo('obrigatorio', v)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mín. escolhas</Label><Input type="number" {...regGrupo('min_escolhas', { valueAsNumber: true })} /></div>
              <div><Label>Máx. escolhas</Label><Input type="number" {...regGrupo('max_escolhas', { valueAsNumber: true })} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowGrupoForm(false)}>Cancelar</Button>
              <Button type="submit" disabled={sGrupo}>{sGrupo ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal item */}
      <Dialog open={!!showItemForm} onOpenChange={() => { setShowItemForm(null); resetItem() }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Novo Item</DialogTitle></DialogHeader>
          <form onSubmit={hsItem(onSubmitItem)} className="space-y-3">
            <div><Label>Nome *</Label><Input {...regItem('nome')} placeholder="Ex: Barbecue" /></div>
            <div><Label>Preço adicional (R$)</Label><Input type="number" step="0.01" {...regItem('preco', { valueAsNumber: true })} placeholder="0,00" /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowItemForm(null)}>Cancelar</Button>
              <Button type="submit" disabled={sItem}>{sItem ? 'Salvando...' : 'Adicionar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
