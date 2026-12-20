import { FormEvent, useMemo, useState } from 'react'
import { useNow } from '@/hooks/useNow'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, formatDistanceToNow, isSameDay } from 'date-fns'
import { AlertTriangle, Calendar, Check, Clock, X } from 'lucide-react'
import { bookingsApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { BookingStatus } from '@/utils/constants'
import type { Booking } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Textarea'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

type Tab = 'pending' | 'upcoming' | 'history'

const STATUS_META: Record<string, { text: string; variant: 'warning' | 'success' | 'danger' | 'default' }> = {
  PENDING: { text: 'Awaiting approval', variant: 'warning' },
  APPROVED: { text: 'Confirmed', variant: 'success' },
  REJECTED: { text: 'Rejected', variant: 'danger' },
  CANCELLED: { text: 'Cancelled', variant: 'default' },
}

const overlaps = (a: Booking, b: Booking) =>
  a.id !== b.id && a.facilityId === b.facilityId && new Date(a.startTime) < new Date(b.endTime) && new Date(a.endTime) > new Date(b.startTime)

function when(b: Booking) {
  const s = new Date(b.startTime)
  const e = new Date(b.endTime)
  return isSameDay(s, e) ? `${format(s, 'EEE d MMM yyyy, h:mm a')} – ${format(e, 'h:mm a')}` : `${format(s, 'd MMM, h:mm a')} – ${format(e, 'd MMM, h:mm a')}`
}

export function AdminBookingsPage() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const tab = (['pending', 'upcoming', 'history'].includes(params.get('tab') ?? '') ? params.get('tab') : 'pending') as Tab
  const [rejecting, setRejecting] = useState<Booking | null>(null)

  const pending = useQuery({
    queryKey: ['admin-bookings', 'PENDING'],
    queryFn: () => bookingsApi.getAll({ page: 1, limit: 100, status: BookingStatus.PENDING }),
  })
  const approved = useQuery({
    queryKey: ['admin-bookings', 'APPROVED'],
    queryFn: () => bookingsApi.getAll({ page: 1, limit: 100, status: BookingStatus.APPROVED, startDate: new Date(Date.now() - 90 * 864e5).toISOString() }),
  })
  const rejected = useQuery({
    queryKey: ['admin-bookings', 'REJECTED'],
    queryFn: () => bookingsApi.getAll({ page: 1, limit: 50, status: BookingStatus.REJECTED }),
    enabled: tab === 'history',
  })

  const now = useNow()
  const pendingList = pending.data?.data ?? []
  const approvedList = approved.data?.data ?? []
  const upcoming = approvedList.filter((b) => +new Date(b.endTime) >= now)
  const history = useMemo(() => {
    const cutoff = now
    return [...(approved.data?.data ?? []).filter((b) => +new Date(b.endTime) < cutoff), ...(rejected.data?.data ?? [])].sort(
      (a, b) => +new Date(b.startTime) - +new Date(a.startTime)
    )
  }, [approved.data, rejected.data, now])

  const refresh = (msg: string) => {
    dispatch(addToast({ type: 'success', message: msg }))
    queryClient.invalidateQueries({ queryKey: ['admin-bookings'] })
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
  }
  const onError = (e: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) }))
  const approve = useMutation({
    mutationFn: (b: Booking) => bookingsApi.approve(b.id),
    onSuccess: () => refresh('Booking confirmed. The student was notified.'),
    onError,
  })
  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => bookingsApi.reject(id, reason),
    onSuccess: () => {
      setRejecting(null)
      refresh('Booking rejected. The student was told why.')
    },
    onError,
  })

  const list = tab === 'pending' ? pendingList : tab === 'upcoming' ? upcoming : history
  const loading = tab === 'pending' ? pending.isLoading : tab === 'upcoming' ? approved.isLoading : approved.isLoading || rejected.isLoading

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Bookings</h1>
        <p className="text-[var(--text-secondary)]">Approve facility requests. Clashing requests are flagged so only one gets the slot.</p>
      </header>

      <div className="flex gap-1 rounded-lg bg-[var(--bg-tertiary)] p-1" role="tablist">
        {(
          [
            ['pending', 'To approve', pendingList.length],
            ['upcoming', 'Upcoming', upcoming.length],
            ['history', 'History', undefined],
          ] as const
        ).map(([id, label, count]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setParams({ tab: id }, { replace: true })}
            className={cn(
              'flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium',
              tab === id ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)]'
            )}
          >
            {label}
            {!!count && <span className={cn('rounded-full px-1.5 text-xs', id === 'pending' ? 'bg-amber-500 text-white' : 'bg-[var(--bg-secondary)]')}>{count}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={tab === 'pending' ? 'Nothing to approve' : tab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}
          description={tab === 'pending' ? 'New requests from students and staff appear here.' : ''}
        />
      ) : (
        <ul className="space-y-3">
          {list.map((b) => {
            const expired = b.status === 'PENDING' && +new Date(b.startTime) < now
            const takenBy = b.status === 'PENDING' ? approvedList.find((a) => overlaps(a, b)) : undefined
            const rivals = b.status === 'PENDING' ? pendingList.filter((p) => overlaps(p, b)) : []
            const busy = (approve.isPending && approve.variables?.id === b.id) || (reject.isPending && reject.variables?.id === b.id)
            const meta = STATUS_META[b.status]
            return (
              <li key={b.id}>
                <Card className={cn('p-4', expired && 'opacity-70')}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 flex-1 gap-3">
                      <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
                        <span className="text-[10px] font-semibold uppercase">{format(new Date(b.startTime), 'MMM')}</span>
                        <span className="text-xl font-bold leading-none">{format(new Date(b.startTime), 'd')}</span>
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-[var(--text-primary)]">{b.facility?.name ?? 'Facility'}</p>
                          {meta && <Badge variant={meta.variant}>{meta.text}</Badge>}
                          {expired && <Badge variant="default">Time has passed</Badge>}
                        </div>
                        <p className="flex items-center gap-1 text-sm text-[var(--text-secondary)]">
                          <Clock className="h-3.5 w-3.5" /> {when(b)}
                        </p>
                        <p className="text-sm text-[var(--text-secondary)]">{b.purpose}</p>
                        <p className="text-xs text-[var(--text-tertiary)]">
                          {b.user?.name ?? 'User'}
                          {b.user?.email ? ` · ${b.user.email}` : ''} · requested {formatDistanceToNow(new Date(b.createdAt), { addSuffix: true })}
                        </p>
                        {b.rejectionReason && <p className="text-xs text-red-500">Reason: {b.rejectionReason}</p>}
                        {takenBy && (
                          <p className="flex items-center gap-1 text-xs text-red-500">
                            <AlertTriangle className="h-3.5 w-3.5" /> Slot already confirmed for {takenBy.user?.name ?? 'someone else'} ({format(new Date(takenBy.startTime), 'h:mm a')}–
                            {format(new Date(takenBy.endTime), 'h:mm a')}). Reject this one.
                          </p>
                        )}
                        {!takenBy && rivals.length > 0 && (
                          <p className="flex items-center gap-1 text-xs text-amber-600">
                            <AlertTriangle className="h-3.5 w-3.5" /> Clashes with {rivals.length} other request{rivals.length > 1 ? 's' : ''} (
                            {rivals.map((r) => r.user?.name ?? 'user').join(', ')}). Approving this one blocks them.
                          </p>
                        )}
                      </div>
                    </div>
                    {b.status === 'PENDING' && (
                      <div className="flex gap-2">
                        <Button size="sm" variant="danger" disabled={busy} onClick={() => setRejecting(b)}>
                          <X className="mr-1 h-4 w-4" /> Reject
                        </Button>
                        {!expired && !takenBy && (
                          <Button size="sm" variant="success" loading={approve.isPending && approve.variables?.id === b.id} disabled={busy} onClick={() => approve.mutate(b)}>
                            <Check className="mr-1 h-4 w-4" /> Approve
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      <RejectBookingModal
        key={rejecting?.id ?? 'none'}
        booking={rejecting}
        loading={reject.isPending}
        onClose={() => setRejecting(null)}
        onSubmit={(reason) => rejecting && reject.mutate({ id: rejecting.id, reason })}
      />
    </div>
  )
}

function RejectBookingModal({
  booking,
  loading,
  onClose,
  onSubmit,
}: {
  booking: Booking | null
  loading: boolean
  onClose: () => void
  onSubmit: (reason: string) => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = reason.trim()
    if (r.length < 3) return setError('Tell the requester why (at least 3 characters)')
    onSubmit(r)
  }
  const presets = ['The slot is already booked', 'Facility is closed for maintenance', 'Please book a larger room', 'The requested time has passed']
  return (
    <Modal open={!!booking} onClose={onClose} title="Reject booking" description={booking ? `${booking.facility?.name ?? 'Facility'} · ${when(booking)}` : undefined} size="sm">
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button key={p} type="button" onClick={() => setReason(p)} className="rounded-full border border-[var(--border-color)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-brand-primary">
              {p}
            </button>
          ))}
        </div>
        <Textarea label="Reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} error={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={loading}>
            Reject
          </Button>
        </div>
      </form>
    </Modal>
  )
}
