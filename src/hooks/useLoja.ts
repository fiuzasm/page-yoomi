import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Loja } from '@/types'

/** Hook para buscar a configuração da loja ativa. */
export function useLoja() {
  return useQuery<Loja | null>({
    queryKey: ['loja'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lojas')
        .select('*')
        .eq('ativo', true)
        .single()
      if (error) return null
      return data as Loja
    },
    staleTime: 1000 * 60 * 5,
  })
}
