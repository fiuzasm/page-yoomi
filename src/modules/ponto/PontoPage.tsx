import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowLeft, Clock, LogIn, LogOut } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { useToast } from '@/components/ui/toast'
import type { Funcionario, RegistroPonto } from '@/types'

export function PontoPage() {
  const queryClient = useQueryClient()
  const { success, error: showError } = useToast()
  const [pin, setPin] = useState('')
  const [funcionarioEncontrado, setFuncionarioEncontrado] = useState<Funcionario | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [tipoRegistro, setTipoRegistro] = useState<'entrada' | 'saida' | null>(null)

  const { data: registros = [] } = useQuery<(RegistroPonto & { funcionario: Funcionario })[]>({
    queryKey: ['registros-ponto-hoje'],
    queryFn: async () => {
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
      const { data } = await supabase
        .from('registros_ponto')
        .select('*, funcionario:funcionarios(*)')
        .gte('timestamp', hoje.toISOString())
        .order('timestamp', { ascending: false })
      return (data ?? []) as (RegistroPonto & { funcionario: Funcionario })[]
    },
    refetchInterval: 30000,
  })

  const buscarFuncionario = useMutation({
    mutationFn: async (pinDigitado: string) => {
      const { data } = await supabase
        .from('funcionarios')
        .select('*')
        .eq('pin', pinDigitado)
        .eq('ativo', true)
        .single()
      return data as Funcionario | null
    },
    onSuccess: (funcionario) => {
      if (!funcionario) {
        showError('PIN inválido', 'Funcionário não encontrado')
        setPin('')
        return
      }
      setFuncionarioEncontrado(funcionario)

      // Verifica último registro para sugerir entrada ou saída
      const ultimoRegistro = registros.find(r => r.funcionario_id === funcionario.id)
      setTipoRegistro(ultimoRegistro?.tipo === 'entrada' ? 'saida' : 'entrada')
      setConfirmando(true)
    },
    onError: () => { showError('PIN inválido'); setPin('') },
  })

  const registrarPonto = useMutation({
    mutationFn: async () => {
      if (!funcionarioEncontrado || !tipoRegistro) return
      const { error } = await supabase.from('registros_ponto').insert({
        funcionario_id: funcionarioEncontrado.id,
        tipo: tipoRegistro,
        timestamp: new Date().toISOString(),
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registros-ponto-hoje'] })
      success(
        tipoRegistro === 'entrada' ? '✅ Entrada registrada!' : '👋 Saída registrada!',
        `${funcionarioEncontrado?.nome} — ${format(new Date(), 'HH:mm')}`
      )
      setConfirmando(false)
      setFuncionarioEncontrado(null)
      setPin('')
      setTipoRegistro(null)
    },
    onError: () => showError('Erro ao registrar ponto'),
  })

  function addDigit(d: string) {
    if (pin.length < 6) setPin(prev => prev + d)
  }

  function removeDigit() { setPin(prev => prev.slice(0, -1)) }

  function handleConfirm() {
    if (pin.length < 4) { showError('PIN muito curto'); return }
    buscarFuncionario.mutate(pin)
  }

  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      <header className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
        <Link to="/hub" className="p-2 rounded-lg hover:bg-gray-800 text-gray-400">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-orange-500" />
          <span className="font-bold">Sistema de Ponto</span>
        </div>
        <div className="ml-auto text-xl font-bold tabular-nums text-gray-300">
          {format(new Date(), 'HH:mm:ss')}
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Terminal de ponto */}
        <div className="flex-1 flex items-center justify-center p-8">
          {!confirmando ? (
            <div className="w-full max-w-sm">
              <h2 className="text-xl font-bold text-center mb-8 text-gray-200">Digite seu PIN</h2>

              {/* Display do PIN */}
              <div className="flex justify-center gap-3 mb-8">
                {Array.from({ length: Math.max(4, pin.length) }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-lg font-bold transition-all ${
                      i < pin.length ? 'border-orange-500 bg-orange-500/20 text-orange-400' : 'border-gray-700 bg-gray-800'
                    }`}
                  >
                    {i < pin.length ? '●' : ''}
                  </div>
                ))}
              </div>

              {/* Teclado */}
              <div className="grid grid-cols-3 gap-3">
                {KEYS.map((key, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (key === '⌫') removeDigit()
                      else if (key !== '') addDigit(key)
                    }}
                    disabled={key === ''}
                    className={`h-14 rounded-xl text-xl font-bold transition-all ${
                      key === '' ? 'cursor-default' :
                      key === '⌫' ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' :
                      'bg-gray-800 hover:bg-gray-700 text-white border border-gray-700'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>

              <Button
                className="w-full mt-6"
                size="lg"
                disabled={pin.length < 4 || buscarFuncionario.isPending}
                onClick={handleConfirm}
              >
                {buscarFuncionario.isPending ? 'Verificando...' : 'Confirmar'}
              </Button>
            </div>
          ) : (
            <div className="w-full max-w-sm text-center">
              <div className="w-20 h-20 rounded-full bg-orange-500/20 border-2 border-orange-500 flex items-center justify-center text-3xl font-bold text-orange-400 mx-auto mb-4">
                {funcionarioEncontrado?.nome.charAt(0)}
              </div>
              <h2 className="text-2xl font-bold text-white">{funcionarioEncontrado?.nome}</h2>
              <p className="text-gray-400 mt-1">{funcionarioEncontrado?.cargo}</p>
              <p className="text-gray-500 text-sm mt-3">{format(new Date(), "HH:mm 'de' dd/MM/yyyy", { locale: ptBR })}</p>

              <div className={`mt-6 p-4 rounded-xl border-2 ${tipoRegistro === 'entrada' ? 'border-green-500 bg-green-500/10' : 'border-red-500 bg-red-500/10'}`}>
                <p className={`text-lg font-bold ${tipoRegistro === 'entrada' ? 'text-green-400' : 'text-red-400'}`}>
                  {tipoRegistro === 'entrada' ? '📥 Registrar Entrada' : '📤 Registrar Saída'}
                </p>
              </div>

              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1 border-gray-700 text-gray-300 hover:bg-gray-800"
                  onClick={() => { setConfirmando(false); setPin('') }}>
                  Cancelar
                </Button>
                <Button
                  className={`flex-1 ${tipoRegistro === 'entrada' ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'}`}
                  onClick={() => registrarPonto.mutate()}
                  disabled={registrarPonto.isPending}
                >
                  {tipoRegistro === 'entrada' ? <LogIn className="h-4 w-4" /> : <LogOut className="h-4 w-4" />}
                  {registrarPonto.isPending ? 'Registrando...' : 'Confirmar'}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Registros do dia */}
        <div className="md:w-80 bg-gray-800 border-t md:border-t-0 md:border-l border-gray-700 p-5">
          <h3 className="font-semibold text-gray-300 mb-4 text-sm">Registros de Hoje</h3>
          <div className="space-y-3 overflow-y-auto max-h-[60vh]">
            {registros.map(r => (
              <div key={r.id} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${r.tipo === 'entrada' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                  {r.tipo === 'entrada' ? <LogIn className="h-4 w-4 text-green-400" /> : <LogOut className="h-4 w-4 text-red-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-200 truncate">{r.funcionario?.nome}</p>
                  <p className="text-xs text-gray-500 capitalize">{r.tipo}</p>
                </div>
                <span className="text-xs text-gray-400 tabular-nums">{format(new Date(r.timestamp), 'HH:mm')}</span>
              </div>
            ))}
            {registros.length === 0 && (
              <p className="text-xs text-gray-600 text-center py-4">Nenhum registro hoje</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
