import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Clock, Save } from 'lucide-react'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useLoja } from '@/hooks/useLoja'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

interface HorarioRow {
  id?: string
  loja_id?: string
  dia_semana: number
  hora_abertura: string
  hora_fechamento: string
  ativo: boolean
}

function defaultHorarios(): HorarioRow[] {
  return DIAS.map((_, i) => ({
    dia_semana: i,
    hora_abertura: '11:00',
    hora_fechamento: '22:00',
    ativo: i !== 0, // domingo fechado por padrão
  }))
}

export function HorariosPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const { data: loja } = useLoja()
  const [horarios, setHorarios] = useState<HorarioRow[]>(defaultHorarios())

  const { data: dbHorarios, isLoading } = useQuery<HorarioRow[]>({
    queryKey: ['horarios-funcionamento'],
    queryFn: async () => {
      const { data } = await supabase.from('horarios_funcionamento').select('*').order('dia_semana')
      return (data ?? []) as HorarioRow[]
    },
  })

  useEffect(() => {
    if (dbHorarios && dbHorarios.length > 0) {
      const base = defaultHorarios()
      dbHorarios.forEach(h => { base[h.dia_semana] = { ...h } })
      setHorarios(base)
    }
  }, [dbHorarios])

  function update(dia: number, field: keyof HorarioRow, value: string | boolean) {
    setHorarios(prev => prev.map(h => h.dia_semana === dia ? { ...h, [field]: value } : h))
  }

  function copiarSegunda() {
    const segunda = horarios[1]
    setHorarios(prev => prev.map(h =>
      h.dia_semana >= 1 && h.dia_semana <= 5
        ? { ...h, hora_abertura: segunda.hora_abertura, hora_fechamento: segunda.hora_fechamento, ativo: segunda.ativo }
        : h
    ))
    success('Copiado para dias úteis')
  }

  const salvar = useMutation({
    mutationFn: async () => {
      if (!loja?.id) throw new Error('Loja não encontrada')
      // Deleta os existentes e reinsere
      await supabase.from('horarios_funcionamento').delete().eq('loja_id', loja.id)
      const { error } = await supabase.from('horarios_funcionamento').insert(
        horarios.map(h => ({ ...h, loja_id: loja.id, id: undefined }))
      )
      if (error) throw error
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['horarios-funcionamento'] }); success('Horários salvos!') },
    onError: () => showError('Erro ao salvar horários'),
  })

  if (isLoading) return <PageLoading />

  const horariosAtivos = horarios.filter(h => h.ativo).length

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Horários de Funcionamento</h1>
          <p className="text-sm text-gray-500">{horariosAtivos} de 7 dias ativos</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={copiarSegunda}>Copiar Seg→Sex</Button>
          <Button onClick={() => salvar.mutate()} disabled={salvar.isPending}>
            <Save className="h-4 w-4" />
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {horarios.map((h, i) => (
          <div key={h.dia_semana} className={`flex items-center gap-4 px-5 py-4 ${i !== 0 ? 'border-t border-gray-50' : ''}`}>
            <Switch
              checked={h.ativo}
              onCheckedChange={v => update(h.dia_semana, 'ativo', v)}
            />
            <div className="w-24">
              <p className={`text-sm font-semibold ${h.ativo ? 'text-gray-900' : 'text-gray-400'}`}>{DIAS[h.dia_semana]}</p>
              {!h.ativo && <p className="text-xs text-red-400">Fechado</p>}
            </div>
            {h.ativo ? (
              <div className="flex items-center gap-3 flex-1">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-400 shrink-0" />
                  <Input
                    type="time"
                    value={h.hora_abertura}
                    onChange={e => update(h.dia_semana, 'hora_abertura', e.target.value)}
                    className="w-32 text-sm"
                  />
                </div>
                <span className="text-gray-400">até</span>
                <Input
                  type="time"
                  value={h.hora_fechamento}
                  onChange={e => update(h.dia_semana, 'hora_fechamento', e.target.value)}
                  className="w-32 text-sm"
                />
              </div>
            ) : (
              <div className="flex-1">
                <p className="text-sm text-gray-400 italic">Estabelecimento fechado</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl p-4">
        <p className="text-sm text-blue-700 font-medium">💡 Dica</p>
        <p className="text-xs text-blue-600 mt-1">Use "Copiar Seg→Sex" para aplicar o mesmo horário em todos os dias úteis de uma vez.</p>
      </div>
    </div>
  )
}
