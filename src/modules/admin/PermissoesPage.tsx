import { useState } from 'react'
import { Shield, Plus, Edit2, Trash2, Check, X, UserCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { supabase } from '@/lib/supabase'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'

type Perfil = 'admin' | 'gerente' | 'atendente'

interface UsuarioPermissao {
  id: string
  email: string
  perfil: Perfil
  modulos: string[]
  criado_em: string
}

const MODULOS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'produtos', label: 'Produtos/Cardápio' },
  { id: 'clientes', label: 'Clientes' },
  { id: 'financeiro', label: 'Financeiro' },
  { id: 'delivery', label: 'Entregas' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'configuracoes', label: 'Configurações' },
  { id: 'permissoes', label: 'Permissões' },
  { id: 'logs', label: 'Logs de Auditoria' },
]

const PERFIL_MODULOS: Record<Perfil, string[]> = {
  admin: MODULOS.map(m => m.id),
  gerente: ['dashboard', 'pedidos', 'produtos', 'clientes', 'financeiro', 'delivery', 'marketing'],
  atendente: ['pedidos', 'clientes'],
}

const PERFIL_COLORS: Record<Perfil, string> = {
  admin: 'bg-red-100 text-red-700',
  gerente: 'bg-blue-100 text-blue-700',
  atendente: 'bg-green-100 text-green-700',
}

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
  perfil: z.enum(['admin', 'gerente', 'atendente']),
})
type Form = z.infer<typeof schema>

// Dados simulados (integração real exigiria Supabase Auth Admin API)
const USUARIOS_MOCK: UsuarioPermissao[] = [
  { id: '1', email: 'trandsmidia@gmail.com', perfil: 'admin', modulos: MODULOS.map(m => m.id), criado_em: new Date().toISOString() },
]

export function PermissoesPage() {
  const { success, error: showError } = useToast()
  const [usuarios, setUsuarios] = useState<UsuarioPermissao[]>(USUARIOS_MOCK)
  const [showForm, setShowForm] = useState(false)
  const [editando, setEditando] = useState<UsuarioPermissao | null>(null)
  const [deletando, setDeletando] = useState<UsuarioPermissao | null>(null)
  const [perfilSelecionado, setPerfilSelecionado] = useState<Perfil>('atendente')
  const [modulosSelecionados, setModulosSelecionados] = useState<string[]>(PERFIL_MODULOS.atendente)

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { perfil: 'atendente' },
  })
  const perfil = watch('perfil') as Perfil

  function handlePerfilChange(p: Perfil) {
    setValue('perfil', p)
    setPerfilSelecionado(p)
    setModulosSelecionados(PERFIL_MODULOS[p])
  }

  function toggleModulo(id: string) {
    setModulosSelecionados(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id])
  }

  function handleClose() { setShowForm(false); setEditando(null); reset(); setPerfilSelecionado('atendente'); setModulosSelecionados(PERFIL_MODULOS.atendente) }

  async function onSubmit(data: Form) {
    try {
      // Cria usuário no Supabase Auth
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
      })
      if (error) throw error

      const novoUsuario: UsuarioPermissao = {
        id: authData.user?.id ?? crypto.randomUUID(),
        email: data.email,
        perfil: data.perfil as Perfil,
        modulos: modulosSelecionados,
        criado_em: new Date().toISOString(),
      }
      setUsuarios(prev => [...prev, novoUsuario])
      success('Usuário criado! Email de confirmação enviado.')
      handleClose()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erro ao criar usuário'
      showError(msg)
    }
  }

  function atualizarPerfil(id: string, novosPerfil: Perfil, novosModulos: string[]) {
    setUsuarios(prev => prev.map(u => u.id === id ? { ...u, perfil: novosPerfil, modulos: novosModulos } : u))
    success('Permissões atualizadas')
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestão de Permissões</h1>
          <p className="text-sm text-gray-500">Controle de acesso por módulo (RBAC)</p>
        </div>
        <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4" /> Novo Usuário</Button>
      </div>

      {/* Perfis */}
      <div className="grid grid-cols-3 gap-4">
        {(['admin', 'gerente', 'atendente'] as Perfil[]).map(p => (
          <div key={p} className={`rounded-2xl border p-4 ${p === 'admin' ? 'border-red-200 bg-red-50' : p === 'gerente' ? 'border-blue-200 bg-blue-50' : 'border-green-200 bg-green-50'}`}>
            <div className="flex items-center gap-2 mb-2">
              <Shield className={`h-4 w-4 ${p === 'admin' ? 'text-red-600' : p === 'gerente' ? 'text-blue-600' : 'text-green-600'}`} />
              <span className="font-semibold text-gray-900 capitalize">{p}</span>
            </div>
            <p className="text-xs text-gray-500">{PERFIL_MODULOS[p].length} módulos de acesso</p>
            <p className="text-xs text-gray-500">{usuarios.filter(u => u.perfil === p).length} usuário(s)</p>
          </div>
        ))}
      </div>

      {/* Tabela de usuários */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">Usuários do Sistema</h3>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-50">
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500">Usuário</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500">Perfil</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 hidden md:table-cell">Módulos</th>
              <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500">Ações</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u, i) => (
              <tr key={u.id} className={`${i !== 0 ? 'border-t border-gray-50' : ''} hover:bg-gray-50/50`}>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-sm">
                      {u.email.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-medium text-gray-900">{u.email}</span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${PERFIL_COLORS[u.perfil]}`}>{u.perfil}</span>
                </td>
                <td className="px-5 py-3 hidden md:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {u.modulos.slice(0, 4).map(m => (
                      <span key={m} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{m}</span>
                    ))}
                    {u.modulos.length > 4 && <span className="text-xs text-gray-400">+{u.modulos.length - 4}</span>}
                  </div>
                </td>
                <td className="px-5 py-3 text-center">
                  <div className="flex gap-1 justify-center">
                    <Button size="icon-sm" variant="ghost" onClick={() => { setEditando(u); setPerfilSelecionado(u.perfil); setModulosSelecionados(u.modulos); setShowForm(true) }}><Edit2 className="h-3.5 w-3.5" /></Button>
                    {u.email !== 'trandsmidia@gmail.com' && (
                      <Button size="icon-sm" variant="ghost" onClick={() => setDeletando(u)} className="hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Form */}
      <Dialog open={showForm} onOpenChange={handleClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editando ? 'Editar Permissões' : 'Novo Usuário'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {!editando && (
              <>
                <div>
                  <Label>Email</Label>
                  <Input type="email" {...register('email')} placeholder="usuario@email.com" />
                  {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <Label>Senha temporária</Label>
                  <Input type="password" {...register('password')} placeholder="Mínimo 6 caracteres" />
                  {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
                </div>
              </>
            )}
            <div>
              <Label>Perfil de acesso</Label>
              <Select value={editando ? editando.perfil : perfil} onValueChange={v => handlePerfilChange(v as Perfil)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin — Acesso total</SelectItem>
                  <SelectItem value="gerente">Gerente — Acesso operacional</SelectItem>
                  <SelectItem value="atendente">Atendente — Acesso limitado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-2 block">Módulos permitidos</Label>
              <div className="grid grid-cols-2 gap-2">
                {MODULOS.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModulo(m.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border transition-colors ${
                      modulosSelecionados.includes(m.id)
                        ? 'bg-orange-50 border-orange-300 text-orange-700'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {modulosSelecionados.includes(m.id)
                      ? <Check className="h-3 w-3 text-orange-600 shrink-0" />
                      : <X className="h-3 w-3 text-gray-400 shrink-0" />}
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
              {editando ? (
                <Button type="button" onClick={() => { atualizarPerfil(editando.id, perfilSelecionado, modulosSelecionados); handleClose() }}>
                  <UserCheck className="h-4 w-4" /> Atualizar
                </Button>
              ) : (
                <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Criando...' : 'Criar Usuário'}</Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deletando}
        onOpenChange={() => setDeletando(null)}
        title={`Remover ${deletando?.email}?`}
        description="O usuário perderá acesso ao sistema."
        variant="destructive"
        confirmLabel="Remover"
        onConfirm={() => { setUsuarios(prev => prev.filter(u => u.id !== deletando?.id)); setDeletando(null); success('Usuário removido') }}
      />
    </div>
  )
}
