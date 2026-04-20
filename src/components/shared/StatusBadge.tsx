import { Badge } from '@/components/ui/badge'
import { statusLabel, statusColor } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  className?: string
}

/** Badge colorido para exibir o status de um pedido. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', statusColor(status), className)}>
      {statusLabel(status)}
    </span>
  )
}
