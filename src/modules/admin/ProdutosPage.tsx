import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Edit2, Trash2, ToggleLeft, ToggleRight, ImageOff, Package, GripVertical, Upload, X } from 'lucide-react'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Produto, Categoria } from '@/types'
import { useLoja } from '@/hooks/useLoja'

const produtoSchema = z.object({
  nome: z.string().min(2, 'Nome obrigatório'),
  descricao: z.string().optional(),
  preco: z.number({ message: 'Preço inválido' }).positive('Preço deve ser positivo'),
  preco_custo: z.number().min(0),
  categoria_id: z.string().min(1, 'Selecione uma categoria'),
  tempo_preparo_min: z.number().min(1),
  destaque: z.boolean(),
  imagem_url: z.string().optional(),
})

type ProdutoForm = z.infer<typeof produtoSchema>

export function ProdutosPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [search, setSearch] = useState('')
  const [editando, setEditando] = useState<Produto | null>(null)
  const [deletando, setDeletando] = useState<Produto | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [imagemPreview, setImagemPreview] = useState<string>('')
  const [uploadando, setUploadando] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: categorias = [] } = useQuery<Categoria[]>({
    queryKey: ['categorias'],
    queryFn: async () => {
      const { data } = await supabase.from('categorias').select('*').eq('ativo', true).order('ordem')
      return (data ?? []) as Categoria[]
    },
  })

  const { data: produtos = [], isLoading } = useQuery<Produto[]>({
    queryKey: ['produtos'],
    queryFn: async () => {
      const { data } = await supabase.from('produtos').select('*, categoria:categorias(*)').order('ordem')
      return (data ?? []) as Produto[]
    },
  })

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<ProdutoForm>({
    resolver: zodResolver(produtoSchema),
    defaultValues: { preco_custo: 0, tempo_preparo_min: 15, destaque: false, preco: 0, imagem_url: '' },
  })
  const imagemUrl = watch('imagem_url')

  const salvar = useMutation({
    mutationFn: async (data: ProdutoForm) => {
      if (editando) {
        const { error } = await supabase.from('produtos').update(data).eq('id', editando.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('produtos').insert({ ...data, loja_id: loja?.id })
        if (error) throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] })
      success(editando ? 'Produto atualizado!' : 'Produto criado!')
      handleClose()
    },
    onError: () => showError('Erro ao salvar produto'),
  })

  const deletar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('produtos').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] })
      success('Produto removido')
      setDeletando(null)
    },
    onError: () => showError('Erro ao remover produto'),
  })

  const toggleDisponivel = useMutation({
    mutationFn: async ({ id, disponivel }: { id: string; disponivel: boolean }) => {
      await supabase.from('produtos').update({ disponivel }).eq('id', id)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['produtos'] }),
  })

  async function handleUploadImagem(file: File) {
    setUploadando(true)
    try {
      const ext = file.name.split('.').pop()
      const path = `produtos/${Date.now()}.${ext}`
      const { error } = await supabase.storage.from('imagens').upload(path, file, { upsert: true })
      if (error) throw error
      const { data } = supabase.storage.from('imagens').getPublicUrl(path)
      setValue('imagem_url', data.publicUrl)
      setImagemPreview(data.publicUrl)
      success('Imagem enviada!')
    } catch {
      // Fallback: usa URL local via FileReader
      const reader = new FileReader()
      reader.onload = (e) => {
        const url = e.target?.result as string
        setImagemPreview(url)
        setValue('imagem_url', url)
      }
      reader.readAsDataURL(file)
      showError('Sem bucket configurado — usando prévia local')
    } finally {
      setUploadando(false)
    }
  }

  function handleEdit(produto: Produto) {
    setEditando(produto)
    reset({
      nome: produto.nome,
      descricao: produto.descricao ?? '',
      preco: produto.preco,
      preco_custo: produto.preco_custo,
      categoria_id: produto.categoria_id,
      tempo_preparo_min: produto.tempo_preparo_min,
      destaque: produto.destaque,
      imagem_url: produto.imagem_url ?? '',
    })
    setImagemPreview(produto.imagem_url ?? '')
    setShowForm(true)
  }

  function handleClose() {
    setShowForm(false)
    setEditando(null)
    setImagemPreview('')
    reset()
  }

  const onSubmit: SubmitHandler<ProdutoForm> = (data) => salvar.mutate(data)

  const reordenar = useMutation({
    mutationFn: async (lista: Produto[]) => {
      const updates = lista.map((p, i) => supabase.from('produtos').update({ ordem: i }).eq('id', p.id))
      await Promise.all(updates)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['produtos'] }),
  })

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const produtosFiltrados = produtos.filter(p =>
    !search || p.nome.toLowerCase().includes(search.toLowerCase())
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = produtos.findIndex(p => p.id === active.id)
    const newIdx = produtos.findIndex(p => p.id === over.id)
    const nova = arrayMove(produtos, oldIdx, newIdx)
    queryClient.setQueryData(['produtos'], nova)
    reordenar.mutate(nova)
  }

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Produtos</h1>
          <p className="text-sm text-gray-500">{produtos.length} produto{produtos.length !== 1 ? 's' : ''} cadastrado{produtos.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => { reset(); setShowForm(true) }}>
          <Plus className="h-4 w-4" />
          Novo Produto
        </Button>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Buscar produto..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {produtosFiltrados.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Nenhum produto encontrado"
          description="Crie seu primeiro produto para começar"
          action={<Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4" />Criar Produto</Button>}
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={produtosFiltrados.map(p => p.id)} strategy={rectSortingStrategy}>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {produtosFiltrados.map(produto => (
                <SortableProdutoCard
                  key={produto.id}
                  produto={produto}
                  onEdit={() => handleEdit(produto)}
                  onDelete={() => setDeletando(produto)}
                  onToggle={() => toggleDisponivel.mutate({ id: produto.id, disponivel: !produto.disponivel })}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Modal de produto */}
      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar Produto' : 'Novo Produto'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Upload de imagem */}
            <div>
              <Label>Foto do produto</Label>
              <div className="mt-1 flex gap-3">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center cursor-pointer hover:border-orange-400 hover:bg-orange-50 transition-colors shrink-0 overflow-hidden"
                >
                  {(imagemPreview || imagemUrl) ? (
                    <img src={imagemPreview || imagemUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <Upload className="h-5 w-5 text-gray-400 mb-1" />
                      <span className="text-xs text-gray-400">Enviar</span>
                    </>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploadando}>
                    {uploadando ? 'Enviando...' : 'Escolher arquivo'}
                  </Button>
                  <p className="text-xs text-gray-400">JPG, PNG ou WebP. Recomendado: 800×600px</p>
                  <Input
                    {...register('imagem_url')}
                    placeholder="Ou cole uma URL de imagem"
                    className="text-xs"
                    onChange={e => { setValue('imagem_url', e.target.value); setImagemPreview(e.target.value) }}
                  />
                  {(imagemPreview || imagemUrl) && (
                    <button type="button" onClick={() => { setValue('imagem_url', ''); setImagemPreview('') }}
                      className="text-xs text-red-500 flex items-center gap-1 hover:text-red-700">
                      <X className="h-3 w-3" /> Remover imagem
                    </button>
                  )}
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleUploadImagem(f) }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Nome *</Label>
                <Input {...register('nome')} placeholder="Ex: X-Burguer" />
                {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
              </div>

              <div>
                <Label>Categoria *</Label>
                <Select onValueChange={v => setValue('categoria_id', v)} defaultValue={editando?.categoria_id}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categorias.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.categoria_id && <p className="text-xs text-red-500 mt-1">{errors.categoria_id.message}</p>}
              </div>

              <div>
                <Label>Preço de Venda (R$) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                  {...register('preco', { valueAsNumber: true })}
                />
                {errors.preco && <p className="text-xs text-red-500 mt-1">{errors.preco.message}</p>}
              </div>

              <div>
                <Label>Custo (R$)</Label>
                <Input type="number" step="0.01" placeholder="0,00" {...register('preco_custo', { valueAsNumber: true })} />
              </div>

              <div>
                <Label>Tempo de Preparo (min)</Label>
                <Input type="number" {...register('tempo_preparo_min', { valueAsNumber: true })} />
              </div>

              <div className="col-span-2">
                <Label>Descrição</Label>
                <Textarea {...register('descricao')} placeholder="Descreva o produto..." rows={3} />
              </div>

              <div className="col-span-2 flex items-center gap-3">
                <input type="checkbox" id="destaque" {...register('destaque')} className="w-4 h-4 accent-orange-500" />
                <Label htmlFor="destaque">Marcar como destaque (⭐)</Label>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmar exclusão */}
      <ConfirmDialog
        open={!!deletando}
        onOpenChange={() => setDeletando(null)}
        title={`Remover "${deletando?.nome}"?`}
        description="Esta ação não pode ser desfeita."
        variant="destructive"
        confirmLabel="Remover"
        onConfirm={() => deletando && deletar.mutate(deletando.id)}
        loading={deletar.isPending}
      />
    </div>
  )
}

function SortableProdutoCard({ produto, onEdit, onDelete, onToggle }: {
  produto: Produto
  onEdit: () => void
  onDelete: () => void
  onToggle: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: produto.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  return (
    <div ref={setNodeRef} style={style} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all">
      <div className="h-36 bg-gray-100 relative">
        <button {...attributes} {...listeners} className="absolute top-2 right-2 z-10 p-1 bg-white/80 rounded-lg cursor-grab active:cursor-grabbing">
          <GripVertical className="h-4 w-4 text-gray-400" />
        </button>
        {produto.imagem_url ? (
          <img src={produto.imagem_url} alt={produto.nome} className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-300">
            <ImageOff className="h-8 w-8" />
          </div>
        )}
        {produto.destaque && (
          <span className="absolute top-2 left-2 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">⭐ Destaque</span>
        )}
        {!produto.disponivel && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="text-white text-sm font-medium">Indisponível</span>
          </div>
        )}
      </div>
      <div className="p-4">
        <p className="font-semibold text-gray-900 truncate">{produto.nome}</p>
        <p className="text-xs text-gray-400 truncate mt-0.5">{(produto.categoria as Categoria | undefined)?.nome}</p>
        <div className="flex items-center justify-between mt-3">
          <span className="text-lg font-bold text-orange-600">{formatCurrency(produto.preco)}</span>
          <div className="flex gap-1.5">
            <button onClick={onToggle} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
              {produto.disponivel ? <ToggleRight className="h-4 w-4 text-green-500" /> : <ToggleLeft className="h-4 w-4" />}
            </button>
            <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-600">
              <Edit2 className="h-4 w-4" />
            </button>
            <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
