import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

interface RealtimeOptions {
  table: string
  queryKey: unknown[]
  filter?: string
  onInsert?: (payload: Record<string, unknown>) => void
  onUpdate?: (payload: Record<string, unknown>) => void
  onDelete?: (payload: Record<string, unknown>) => void
}

/**
 * Hook genérico para subscrições Supabase Realtime.
 * Invalida automaticamente o React Query quando detecta mudanças.
 */
export function useRealtime({ table, queryKey, filter, onInsert, onUpdate, onDelete }: RealtimeOptions) {
  const queryClient = useQueryClient()

  useEffect(() => {
    const channelName = `realtime-${table}-${Date.now()}`
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const channel = (supabase.channel(channelName) as any)
      .on(
        'postgres_changes',
        filter
          ? { event: '*', schema: 'public', table, filter }
          : { event: '*', schema: 'public', table },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any) => {
          queryClient.invalidateQueries({ queryKey })
          if (payload.eventType === 'INSERT' && onInsert) onInsert(payload.new as Record<string, unknown>)
          if (payload.eventType === 'UPDATE' && onUpdate) onUpdate(payload.new as Record<string, unknown>)
          if (payload.eventType === 'DELETE' && onDelete) onDelete(payload.old as Record<string, unknown>)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [table, filter, queryKey.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
}
