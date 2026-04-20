import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, Users } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Funcionario } from '@/types'
import { useLoja } from '@/hooks/useLoja'

const schema = z.object({
  nome: z.string().min(2),
  cargo: z.string().optional(),
  pin: z.string().min(4, 'PIN deve ter ao menos 4 dígitos').max(6),
  salario: z.number().min(0).optional(),
})
type Form = z.infer<typeof schema>

export function FuncionariosPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [showForm, setShowForm] = useState(false)
  const [editando, setEditando] = useState<Funcionario | null>(null)
  const [deletando, setDeletando] = useState<Funcionario | null>(null)

  const { data: funcionarios = [], isLoading } = useQuery<Funcionario[]>({
    queryKey: ['funcionarios'],
    queryFn: async () => {
      const { data } = await supabase.from('funcionarios').select('*').eq('ativo', true).order('nome')
      return (data ?? []) as Funcionario[]
    },
  })

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) })

  const salvar = useMutation({
    mutationFn: async (data: Form) => {
      if (editando) {
        await supabase.from('funcionarios').update(data).eq('id', editando.id)
      } else {
        await supabase.from('funcionarios').insert({ ...data, loja_id: loja?.id })
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funcionarios'] })
      success(editando ? 'Funcionário atualizado!' : 'Funcionário cadastrado!')
      handleClose()
    },
    onError: () => showError('Erro ao salvar'),
  })

  const deletar = useMutation({
    mutationFn: async (id: string) => { await supabase.from('funcionarios').update({ ativo: false }).eq('id', id) },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['funcionarios'] }); setDeletando(null); success('Funcionário removido') },
    onError: () => showError('Erro ao remover'),
  })

  function handleEdit(f: Funcionario) {
    setEditando(f)
    reset({ nome: f.nome, cargo: f.cargo ?? '', pin: f.pin, salario: f.salario ?? undefined })
    setShowForm(true)
  }

  function handleClose() { setShowForm(false); setEditando(null); reset() }

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Funcionários</h1>
          <p className="text-sm text-gray-500">{funcionarios.length} funcionário{funcionarios.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => { reset(); setShowForm(true) }}><Plus className="h-4 w-4" />Novo Funcionário</Button>
      </div>

      {funcionarios.length === 0 ? (
        <EmptyState icon={Users} title="Nenhum funcionário" description="Cadastre funcionários para usar o sistema de ponto" />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {funcionarios.map((f, i) => (
            <div key={f.id} className={`flex items-center gap-4 px-5 py-4 ${i !== 0 ? 'border-t border-gray-50' : ''}`}>
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
                {f.nome.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">{f.nome}</p>
                <p className="text-xs text-gray-400">{f.cargo ?? 'Sem cargo'} • PIN: {'•'.repeat(f.pin.length)}</p>
              </div>
              {f.salario && <p className="text-sm font-medium text-gray-600 hidden sm:block">{formatCurrency(f.salario)}/mês</p>}
              <div className="flex gap-1.5">
                <Button size="icon-sm" variant="ghost" onClick={() => handleEdit(f)}><Edit2 className="h-4 w-4" /></Button>
                <Button size="icon-sm" variant="ghost" onClick={() => setDeletando(f)} className="hover:text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editando ? 'Editar Funcionário' : 'Novo Funcionário'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(d => salvar.mutate(d))} className="space-y-4">
            <div><Label>Nome *</Label><Input {...register('nome')} /></div>
            <div><Label>Cargo</Label><Input {...register('cargo')} placeholder="Ex: Atendente" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>PIN (4-6 dígitos) *</Label>
                <Input type="password" inputMode="numeric" maxLength={6} {...register('pin')} />
                {errors.pin && <p className="text-xs text-red-500 mt-1">{errors.pin.message}</p>}
              </div>
              <div>
                <Label>Salário (R$)</Label>
                <Input type="number" step="0.01" {...register('salario', { valueAsNumber: true })} />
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
        variant="destructive"
        confirmLabel="Remover"
        onConfirm={() => deletando && deletar.mutate(deletando.id)}
        loading={deletar.isPending}
      />
    </div>
  )
}
