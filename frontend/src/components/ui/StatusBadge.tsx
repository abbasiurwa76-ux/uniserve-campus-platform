import { ComplaintStatus, BookingStatus, STATUS_COLORS } from '@/utils/constants'
import { formatEnumValue } from '@/utils/format'
import { cn } from '@/lib/cn'

interface StatusBadgeProps {
  status: ComplaintStatus | BookingStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const colorClass = STATUS_COLORS[status] || STATUS_COLORS.SUBMITTED
  
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium',
        colorClass,
        className
      )}
    >
      {formatEnumValue(status)}
    </span>
  )
}
