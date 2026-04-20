import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Ticket, Edit2, Trash2, ToggleRight, ToggleLeft } from 'lucide-react'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { supabase } from '@/lib/supabase'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Cupom } from '@/types'
import { useLoja } from '@/hooks/useLoja'

const schema = z.object({
  codigo: z.string().min(3, 'Código obrigatório'),
  tipo: z.enum(['percentual', 'fixo', 'frete_gratis']),
  valor: z.number().min(0),
  valor_minimo_pedido: z.number().min(0),
  limite_uso: z.number().optional(),
  validade_fim: z.string().optional(),
})
type Form = z.infer<typeof schema>

export function CuponsPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [editando, setEditando] = useState<Cupom | null>(null)
  const [deletando, setDeletando] = useState<Cupom | null>(null)
  const [showForm, setShowForm] = useState(false)

  const { data: cupons = [], isLoading } = useQuery<Cupom[]>({
    queryKey: ['cupons'],
    queryFn: async () => {
      const { data } = await supabase.from('cupons').select('*').order('created_at', { ascending: false })
      return (data ?? []) as Cupom[]
    },
  })

  const { register, handleSubmit, reset, setValue, watch, formState: { isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { tipo: 'percentual', valor: 0, valor_minimo_pedido: 0 },
  })
  const tipo = watch('tipo')

  const salvar = useMutation({
    mutationFn: async (data: Form) => {
      const payload = { ...data, codigo: data.codigo.toUpperCase() }
      if (editando) {
        await supabase.from('cupons').update(payload).eq('id', editando.id)
      } else {
        await supabase.from('cupons').insert({ ...payload, loja_id: loja?.id })
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cupons'] })
      success(editando ? 'Cupom atualizado!' : 'Cupom criado!')
      handleClose()
    },
    onError: () => showError('Erro ao salvar'),
  })

  const deletar = useMutation({
    mutationFn: async (id: string) => { await supabase.from('cupons').delete().eq('id', id) },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['cupons'] }); setDeletando(null); success('Cupom removido') },
    onError: () => showError('Erro ao remover'),
  })

  const toggleAtivo = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => { await supabase.from('cupons').update({ ativo }).eq('id', id) },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cupons'] }),
  })

  function handleEdit(c: Cupom) {
    setEditando(c)
    reset({
      codigo: c.codigo,
      tipo: c.tipo,
      valor: c.valor,
      valor_minimo_pedido: c.valor_minimo_pedido,
      limite_uso: c.limite_uso ?? undefined,
    })
    setShowForm(true)
  }

  function handleClose() { setShowForm(false); setEditando(null); reset() }

  const onSubmit: SubmitHandler<Form> = (data) => salvar.mutate(data)

  const tipoLabel = { percentual: '%', fixo: 'R$', frete_gratis: 'Frete Grátis' }

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cupons</h1>
          <p className="text-sm text-gray-500">{cupons.length} cupons</p>
        </div>
        <Button onClick={() => { reset(); setShowForm(true) }}><Plus className="h-4 w-4" />Novo Cupom</Button>
      </div>

      {cupons.length === 0 ? (
        <EmptyState icon={Ticket} title="Nenhum cupom cadastrado" />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cupons.map(c => (
            <div key={c.id} className={`bg-white rounded-2xl border p-5 shadow-sm ${c.ativo ? 'border-gray-100' : 'border-gray-200 opacity-60'}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="font-mono font-bold text-orange-600 text-lg">{c.codigo}</span>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {c.tipo === 'frete_gratis' ? 'Frete Grátis' : `Desconto ${tipoLabel[c.tipo]} ${c.valor}`}
                  </p>
                </div>
                <button onClick={() => toggleAtivo.mutate({ id: c.id, ativo: !c.ativo })}>
                  {c.ativo ? <ToggleRight className="h-5 w-5 text-green-500" /> : <ToggleLeft className="h-5 w-5 text-gray-400" />}
                </button>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <p>Usos: {c.usos_realizados}{c.limite_uso ? `/${c.limite_uso}` : ''}</p>
                {c.valor_minimo_pedido > 0 && <p>Mínimo: {formatCurrency(c.valor_minimo_pedido)}</p>}
                {c.validade_fim && <p>Válido até: {formatDate(c.validade_fim, 'dd/MM/yyyy')}</p>}
              </div>
              <div className="flex gap-2 mt-4 border-t border-gray-100 pt-3">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => handleEdit(c)}><Edit2 className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="outline" className="flex-1 hover:border-red-300 hover:text-red-600" onClick={() => setDeletando(c)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editando ? 'Editar Cupom' : 'Novo Cupom'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label>Código *</Label>
              <Input {...register('codigo')} placeholder="PROMO10" className="uppercase" onChange={e => setValue('codigo', e.target.value.toUpperCase())} />
            </div>
            <div>
              <Label>Tipo de desconto *</Label>
              <Select onValueChange={v => setValue('tipo', v as Form['tipo'])} defaultValue={editando?.tipo ?? 'percentual'}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentual">Percentual (%)</SelectItem>
                  <SelectItem value="fixo">Valor fixo (R$)</SelectItem>
                  <SelectItem value="frete_gratis">Frete Grátis</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {tipo !== 'frete_gratis' && (
              <div>
                <Label>Valor do desconto *</Label>
                <Input type="number" step="0.01" {...register('valor', { valueAsNumber: true })} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Pedido mínimo (R$)</Label>
                <Input type="number" step="0.01" {...register('valor_minimo_pedido', { valueAsNumber: true })} />
              </div>
              <div>
                <Label>Limite de usos</Label>
                <Input type="number" {...register('limite_uso', { valueAsNumber: true })} placeholder="Ilimitado" />
              </div>
            </div>
            <div>
              <Label>Validade</Label>
              <Input type="date" {...register('validade_fim')} />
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
        title={`Remover cupom "${deletando?.codigo}"?`}
        variant="destructive"
        confirmLabel="Remover"
        onConfirm={() => deletando && deletar.mutate(deletando.id)}
        loading={deletar.isPending}
      />
    </div>
  )
}
