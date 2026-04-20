import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, Users, ShoppingBag, Star, Ban, CheckCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { formatCurrency, formatDate, nivelFidelidadeColor } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Cliente } from '@/types'

export function ClientesPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Cliente | null>(null)

  const { data: clientes = [], isLoading } = useQuery<Cliente[]>({
    queryKey: ['clientes'],
    queryFn: async () => {
      const { data } = await supabase
        .from('clientes')
        .select('*')
        .order('total_gasto', { ascending: false })
      return (data ?? []) as Cliente[]
    },
  })

  const toggleBloqueio = useMutation({
    mutationFn: async ({ id, bloqueado }: { id: string; bloqueado: boolean }) => {
      const { error } = await supabase.from('clientes').update({ bloqueado }).eq('id', id)
      if (error) throw error
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['clientes'] })
      success(vars.bloqueado ? 'Cliente bloqueado' : 'Cliente desbloqueado')
    },
    onError: () => showError('Erro ao atualizar'),
  })

  const filtrados = clientes.filter(c =>
    !search || c.nome.toLowerCase().includes(search.toLowerCase()) || c.telefone.includes(search)
  )

  const nivelLabel = { bronze: 'Bronze', prata: 'Prata', ouro: 'Ouro' }

  if (isLoading) return <PageLoading />

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <p className="text-sm text-gray-500">{clientes.length} cliente{clientes.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input placeholder="Buscar por nome ou telefone..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
      </div>

      {filtrados.length === 0 ? (
        <EmptyState icon={Users} title="Nenhum cliente encontrado" />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500">Cliente</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 hidden sm:table-cell">Telefone</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500">Pedidos</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 hidden md:table-cell">Gasto</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 hidden sm:table-cell">Nível</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((c, i) => (
                <tr key={c.id} className={`${i !== 0 ? 'border-t border-gray-50' : ''} hover:bg-gray-50/50`}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-xs">
                        {c.nome.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{c.nome}</p>
                        {c.bloqueado && <span className="text-xs text-red-500">Bloqueado</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-500 hidden sm:table-cell">{c.telefone}</td>
                  <td className="px-5 py-3 text-sm font-medium text-gray-900 text-right">{c.total_pedidos}</td>
                  <td className="px-5 py-3 text-sm font-semibold text-gray-900 text-right hidden md:table-cell">
                    {formatCurrency(c.total_gasto)}
                  </td>
                  <td className="px-5 py-3 text-center hidden sm:table-cell">
                    <span className={`text-xs font-semibold flex items-center gap-1 justify-center ${nivelFidelidadeColor(c.nivel_fidelidade)}`}>
                      <Star className="h-3 w-3 fill-current" />
                      {nivelLabel[c.nivel_fidelidade]}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-center">
                    <Button
                      size="sm"
                      variant={c.bloqueado ? 'success' : 'destructive'}
                      onClick={() => toggleBloqueio.mutate({ id: c.id, bloqueado: !c.bloqueado })}
                    >
                      {c.bloqueado ? <CheckCircle className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                      {c.bloqueado ? 'Desbloquear' : 'Bloquear'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
