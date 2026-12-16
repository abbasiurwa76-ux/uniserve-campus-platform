import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format, isPast } from 'date-fns'
import { ChevronRight, ClipboardList } from 'lucide-react'
import { dutiesApi } from '@/api'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'

/** Officer home: the duties admins and faculty gave them, open ones first. */
export function MyDutiesCard() {
  const duties = useQuery({ queryKey: ['duties'], queryFn: () => dutiesApi.list() })
  const open = (duties.data ?? []).filter((d) => d.status === 'ASSIGNED' || d.status === 'IN_PROGRESS')

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
          <ClipboardList className="h-5 w-5 text-brand-primary" /> My duties
          {open.length > 0 && <Badge variant="warning">{open.length} open</Badge>}
        </h2>
        <Link to="/dashboard/duties" className="flex items-center text-sm text-brand-primary hover:underline">
          View all <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      {duties.isLoading ? (
        <p className="text-sm text-[var(--text-tertiary)]">Loading…</p>
      ) : open.length === 0 ? (
        <p className="text-sm text-[var(--text-tertiary)]">Nothing assigned to you right now.</p>
      ) : (
        <ul className="divide-y divide-[var(--border-color)]">
          {open.slice(0, 4).map((d) => {
            const late = !!d.dueAt && isPast(new Date(d.dueAt))
            return (
              <li key={d.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--text-primary)]">{d.title}</p>
                  <p className="text-xs text-[var(--text-tertiary)]">From {d.assignedBy?.name ?? 'staff'}</p>
                </div>
                <span className={cn('shrink-0 text-xs', late ? 'text-red-600 dark:text-red-400' : 'text-[var(--text-tertiary)]')}>
                  {d.dueAt ? `${late ? 'Overdue · ' : 'Due '}${format(new Date(d.dueAt), 'd MMM, h:mm a')}` : d.status === 'IN_PROGRESS' ? 'In progress' : 'No due date'}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
