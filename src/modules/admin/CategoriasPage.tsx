import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, Layers } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Categoria } from '@/types'
import { useLoja } from '@/hooks/useLoja'

const schema = z.object({
  nome: z.string().min(2, 'Nome obrigatório'),
  descricao: z.string().optional(),
})
type Form = z.infer<typeof schema>

export function CategoriasPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [editando, setEditando] = useState<Categoria | null>(null)
  const [deletando, setDeletando] = useState<Categoria | null>(null)
  const [showForm, setShowForm] = useState(false)

  const { data: categorias = [], isLoading } = useQuery<Categoria[]>({
    queryKey: ['categorias'],
    queryFn: async () => {
      const { data } = await supabase.from('categorias').select('*').order('ordem')
      return (data ?? []) as Categoria[]
    },
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) })

  const salvar = useMutation({
    mutationFn: async (data: Form) => {
      if (editando) {
        const { error } = await supabase.from('categorias').update(data).eq('id', editando.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('categorias').insert({ ...data, loja_id: loja?.id, ordem: categorias.length })
        if (error) throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categorias'] })
      success(editando ? 'Categoria atualizada!' : 'Categoria criada!')
      handleClose()
    },
    onError: () => showError('Erro ao salvar'),
  })

  const deletar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categorias').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categorias'] })
      setDeletando(null)
      success('Categoria removida')
    },
    onError: () => showError('Erro ao remover. Verifique se há produtos vinculados.'),
  })

  function handleEdit(cat: Categoria) {
    setEditando(cat)
    reset({ nome: cat.nome, descricao: cat.descricao ?? '' })
    setShowForm(true)
  }

  function handleClose() { setShowForm(false); setEditando(null); reset() }

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categorias</h1>
          <p className="text-sm text-gray-500">{categorias.length} categorias</p>
        </div>
        <Button onClick={() => { reset(); setShowForm(true) }}>
          <Plus className="h-4 w-4" /> Nova Categoria
        </Button>
      </div>

      {categorias.length === 0 ? (
        <EmptyState icon={Layers} title="Nenhuma categoria" description="Crie categorias para organizar seus produtos" />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {categorias.map((cat, idx) => (
            <div key={cat.id} className={`flex items-center gap-4 px-5 py-4 ${idx !== 0 ? 'border-t border-gray-50' : ''}`}>
              <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-sm">
                {idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">{cat.nome}</p>
                {cat.descricao && <p className="text-xs text-gray-400 truncate">{cat.descricao}</p>}
              </div>
              <div className="flex gap-1.5">
                <Button size="icon-sm" variant="ghost" onClick={() => handleEdit(cat)}><Edit2 className="h-4 w-4" /></Button>
                <Button size="icon-sm" variant="ghost" onClick={() => setDeletando(cat)} className="hover:text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar Categoria' : 'Nova Categoria'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(d => salvar.mutate(d))} className="space-y-4">
            <div>
              <Label>Nome *</Label>
              <Input {...register('nome')} placeholder="Ex: Hambúrgueres" />
              {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
            </div>
            <div>
              <Label>Descrição</Label>
              <Input {...register('descricao')} placeholder="Opcional" />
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
        description="Produtos vinculados podem ser afetados."
        variant="destructive"
        confirmLabel="Remover"
        onConfirm={() => deletando && deletar.mutate(deletando.id)}
        loading={deletar.isPending}
      />
    </div>
  )
}
