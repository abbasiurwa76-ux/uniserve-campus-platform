import { FormEvent, useMemo, useState } from 'react'
import { useNow } from '@/hooks/useNow'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, formatDistanceToNow } from 'date-fns'
import { Ban, CalendarDays, Check, CreditCard, Download, Phone, Plus, Ticket, Users, X } from 'lucide-react'
import { eventsApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { CampusEvent, EventRegistration } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Textarea'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { CreateEventModal } from '@/pages/dashboard/EventsPage'
import { cn } from '@/lib/cn'

type Tab = 'payments' | 'events'

const pkr = (n: number) => `PKR ${n.toLocaleString()}`
const qty = (r: EventRegistration) => r.ticketQuantity ?? 1
const amountOf = (r: EventRegistration) => {
  const paid = Number(r.amountPaid)
  if (Number.isFinite(paid) && paid > 0) return paid
  return Number(r.event?.feeAmount ?? 0) * qty(r)
}

const REG_META: Record<string, { text: string; variant: 'success' | 'warning' | 'info' | 'default' | 'danger' }> = {
  REGISTERED: { text: 'Confirmed', variant: 'success' },
  PAYMENT_PENDING: { text: 'Not paid yet', variant: 'warning' },
  AWAITING_APPROVAL: { text: 'Payment to verify', variant: 'info' },
  WAITLISTED: { text: 'Waitlist', variant: 'default' },
  CANCELLED: { text: 'Cancelled', variant: 'danger' },
}

export function EventPaymentsPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'events' ? 'events' : 'payments'
  const pending = useQuery({ queryKey: ['admin-events', 'pending-payments'], queryFn: eventsApi.getPendingPayments })

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Events &amp; tickets</h1>
        <p className="text-[var(--text-secondary)]">Verify Raast payments, see who booked each event, and manage events.</p>
      </header>

      <div className="flex gap-1 rounded-lg bg-[var(--bg-tertiary)] p-1" role="tablist">
        {(
          [
            ['payments', 'Payments to verify', CreditCard, pending.data?.length],
            ['events', 'Events & attendees', Ticket, undefined],
          ] as const
        ).map(([id, label, Icon, count]) => (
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
            <Icon className="h-4 w-4" /> {label}
            {!!count && <span className="rounded-full bg-brand-primary px-1.5 text-xs text-white">{count}</span>}
          </button>
        ))}
      </div>

      {tab === 'payments' ? <PaymentsPanel query={pending} /> : <EventsPanel />}
    </div>
  )
}

// ------------------------------------------------------------------ payments

function PaymentsPanel({ query }: { query: ReturnType<typeof useQuery<EventRegistration[]>> }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [rejecting, setRejecting] = useState<EventRegistration | null>(null)

  const refresh = (msg: string) => {
    dispatch(addToast({ type: 'success', message: msg }))
    queryClient.invalidateQueries({ queryKey: ['admin-events'] })
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
  }
  const onError = (e: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) }))

  const approve = useMutation({
    mutationFn: (r: EventRegistration) => eventsApi.approvePayment(r.id),
    onSuccess: () => refresh('Payment verified. The ticket is now confirmed.'),
    onError,
  })
  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => eventsApi.rejectPayment(id, reason),
    onSuccess: () => {
      setRejecting(null)
      refresh('Payment rejected and seats released. The student was notified.')
    },
    onError,
  })

  const items = query.data ?? []
  if (query.isLoading)
    return (
      <div className="space-y-3">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  if (items.length === 0)
    return <EmptyState icon={CreditCard} title="No payments to verify" description="When a student submits a Raast transaction ID it shows up here." />

  return (
    <>
      <p className="text-sm text-[var(--text-tertiary)]">
        Match each transaction ID against your Raast statement before approving.
      </p>
      <ul className="space-y-3" aria-label="Payments to verify">
        {items.map((r) => {
          const busy = (approve.isPending && approve.variables?.id === r.id) || (reject.isPending && reject.variables?.id === r.id)
          return (
            <li key={r.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold text-[var(--text-primary)]">{r.event?.title ?? 'Event'}</p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {r.attendeeName || r.user?.name}
                      {r.user?.registrationId ? ` · ${r.user.registrationId}` : ''}
                      {r.user?.email ? ` · ${r.user.email}` : ''}
                    </p>
                    {r.attendeePhone && (
                      <a href={`tel:${r.attendeePhone}`} className="inline-flex items-center gap-1 text-sm text-brand-primary hover:underline">
                        <Phone className="h-3.5 w-3.5" /> {r.attendeePhone}
                      </a>
                    )}
                  </div>
                  <div className="rounded-lg bg-[var(--bg-secondary)] px-4 py-2 text-right">
                    <p className="text-lg font-bold text-[var(--text-primary)]">{pkr(amountOf(r))}</p>
                    <p className="text-xs text-[var(--text-tertiary)]">
                      {qty(r)} ticket{qty(r) > 1 ? 's' : ''} × {pkr(Number(r.event?.feeAmount ?? 0))}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] pt-3">
                  <p className="text-sm">
                    <span className="text-[var(--text-tertiary)]">Transaction ID </span>
                    <code className="rounded bg-[var(--bg-tertiary)] px-1.5 py-0.5 font-mono text-[var(--text-primary)]">{r.raastReference ?? '—'}</code>
                    <span className="ml-2 text-xs text-[var(--text-tertiary)]">
                      submitted {formatDistanceToNow(new Date(r.paidAt ?? r.createdAt), { addSuffix: true })}
                    </span>
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="danger" disabled={busy} onClick={() => setRejecting(r)}>
                      <X className="mr-1 h-4 w-4" /> Reject
                    </Button>
                    <Button size="sm" variant="success" loading={approve.isPending && approve.variables?.id === r.id} disabled={busy} onClick={() => approve.mutate(r)}>
                      <Check className="mr-1 h-4 w-4" /> Payment received
                    </Button>
                  </div>
                </div>
              </Card>
            </li>
          )
        })}
      </ul>
      <RejectPaymentModal
        key={rejecting?.id ?? 'none'}
        reg={rejecting}
        loading={reject.isPending}
        onClose={() => setRejecting(null)}
        onSubmit={(reason) => rejecting && reject.mutate({ id: rejecting.id, reason })}
      />
    </>
  )
}

function RejectPaymentModal({
  reg,
  loading,
  onClose,
  onSubmit,
}: {
  reg: EventRegistration | null
  loading: boolean
  onClose: () => void
  onSubmit: (reason?: string) => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = reason.trim()
    if (r && r.length < 3) return setError('At least 3 characters, or leave it empty')
    onSubmit(r || undefined)
  }
  return (
    <Modal open={!!reg} onClose={onClose} title="Reject payment" description="The registration is cancelled and its seats go back on sale." size="sm">
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="flex flex-wrap gap-1.5">
          {['No matching transaction found', 'Amount does not match', 'Duplicate transaction ID'].map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} className="rounded-full border border-[var(--border-color)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-brand-primary">
              {r}
            </button>
          ))}
        </div>
        <Textarea label="Reason for the student (optional)" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} error={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={loading}>
            Reject payment
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ------------------------------------------------------------------ events

function EventsPanel() {
  const [creating, setCreating] = useState(false)
  const [open, setOpen] = useState<CampusEvent | null>(null)
  const events = useQuery({ queryKey: ['admin-events', 'list'], queryFn: () => eventsApi.getAll({ page: 1, limit: 100 }) })
  const now = useNow()

  const list = useMemo(() => {
    return [...(events.data?.data ?? [])].sort((a, b) => {
      const ea = +new Date(a.endTime) < now || a.status === 'CANCELLED'
      const eb = +new Date(b.endTime) < now || b.status === 'CANCELLED'
      return Number(ea) - Number(eb) || +new Date(a.startTime) - +new Date(b.startTime)
    })
  }, [events.data, now])

  return (
    <section className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setCreating(true)}>
          <Plus className="mr-1 h-4 w-4" /> New event
        </Button>
      </div>
      {events.isLoading ? (
        <SkeletonCard />
      ) : list.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No events yet" description="Create the first one." />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-left text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Seats</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {list.map((e) => {
                  const taken = e.seatsTaken ?? e.registrationCount ?? 0
                  const pct = e.capacity ? Math.min(100, Math.round((taken / e.capacity) * 100)) : 0
                  const ended = +new Date(e.endTime) < now
                  return (
                    <tr key={e.id} className={cn(ended && 'opacity-60')}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--text-primary)]">{e.title}</p>
                        <p className="text-xs text-[var(--text-tertiary)]">{e.location}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--text-secondary)]">{format(new Date(e.startTime), 'd MMM yyyy, h:mm a')}</td>
                      <td className="px-4 py-3">
                        <p className="text-[var(--text-primary)]">
                          {taken}/{e.capacity}
                        </p>
                        <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                          <div className={cn('h-full rounded-full', pct >= 90 ? 'bg-red-500' : 'bg-brand-primary')} style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">{e.isPaid && Number(e.feeAmount) > 0 ? pkr(Number(e.feeAmount)) : 'Free'}</td>
                      <td className="px-4 py-3">
                        <Badge variant={e.status === 'CANCELLED' ? 'danger' : ended ? 'default' : e.moderationStatus && e.moderationStatus !== 'APPROVED' ? 'warning' : 'success'}>
                          {e.status === 'CANCELLED' ? 'Cancelled' : ended ? 'Ended' : e.moderationStatus && e.moderationStatus !== 'APPROVED' ? 'Awaiting review' : 'Live'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="secondary" onClick={() => setOpen(e)}>
                          <Users className="mr-1 h-4 w-4" /> Attendees
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {open && <AttendeesModal event={open} onClose={() => setOpen(null)} />}
      <CreateEventModal
        open={creating}
        onClose={() => {
          setCreating(false)
          events.refetch()
        }}
      />
    </section>
  )
}

function AttendeesModal({ event, onClose }: { event: CampusEvent; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const regs = useQuery({ queryKey: ['admin-events', 'registrations', event.id], queryFn: () => eventsApi.getRegistrations(event.id) })

  const cancelEvent = useMutation({
    mutationFn: () => eventsApi.cancel(event.id),
    onSuccess: () => {
      dispatch(addToast({ type: 'success', message: 'Event cancelled. Everyone who booked was notified.' }))
      queryClient.invalidateQueries({ queryKey: ['admin-events'] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      onClose()
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const rows = (regs.data ?? []).filter((r) => r.status !== 'CANCELLED')
  const confirmed = rows.filter((r) => r.status === 'REGISTERED')
  const ticketsConfirmed = confirmed.reduce((n, r) => n + qty(r), 0)
  const revenue = confirmed.reduce((n, r) => n + amountOf(r), 0)
  const paidEvent = event.isPaid && Number(event.feeAmount) > 0
  const now = useNow()
  const ended = event.status === 'CANCELLED' || +new Date(event.endTime) < now

  const exportCsv = () => {
    // Quote every cell and defuse spreadsheet formulas (=, +, -, @).
    const esc = (v: unknown) => {
      const t = String(v ?? '')
      return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`
    }
    const lines = [
      ['Name on ticket', 'Account', 'Registration ID', 'Phone', 'Tickets', 'Status', 'Transaction ID', 'Booked at'].map(esc).join(','),
      ...rows.map((r) =>
        [r.attendeeName || r.user?.name, r.user?.email, r.user?.registrationId, r.attendeePhone, qty(r), REG_META[r.status]?.text ?? r.status, r.raastReference, r.createdAt]
          .map(esc)
          .join(',')
      ),
    ]
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${event.title.replace(/[^\w-]+/g, '_')}_attendees.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Modal open onClose={onClose} title={event.title} description={`${format(new Date(event.startTime), 'EEE d MMM yyyy, h:mm a')} · ${event.location}`} size="xl">
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Seats taken" value={`${event.seatsTaken ?? 0} / ${event.capacity}`} />
          <Stat label="Confirmed tickets" value={String(ticketsConfirmed)} />
          <Stat label={paidEvent ? 'Verified revenue' : 'Price'} value={paidEvent ? pkr(revenue) : 'Free'} />
        </div>

        {regs.isLoading ? (
          <div className="h-40 animate-pulse rounded-lg bg-[var(--bg-secondary)]" />
        ) : rows.length === 0 ? (
          <EmptyState icon={Users} title="No bookings yet" description="Bookings appear here as students register." />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[var(--border-color)]">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-left text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Contact</th>
                  <th className="px-3 py-2 font-medium">Tickets</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2">
                      <p className="text-[var(--text-primary)]">{r.attendeeName || r.user?.name}</p>
                      <p className="text-xs text-[var(--text-tertiary)]">{r.user?.registrationId ?? r.user?.email}</p>
                    </td>
                    <td className="px-3 py-2 text-[var(--text-secondary)]">{r.attendeePhone ?? '—'}</td>
                    <td className="px-3 py-2 text-[var(--text-primary)]">{qty(r)}</td>
                    <td className="px-3 py-2">
                      <Badge variant={REG_META[r.status]?.variant ?? 'default'}>{REG_META[r.status]?.text ?? r.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-4">
          <Button variant="secondary" disabled={!rows.length} onClick={exportCsv}>
            <Download className="mr-1 h-4 w-4" /> Export CSV
          </Button>
          {!ended &&
            (confirmCancel ? (
              <span className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-secondary)]">
                Cancel the event and notify {rows.length} booking{rows.length === 1 ? '' : 's'}?
                <Button size="sm" variant="danger" loading={cancelEvent.isPending} onClick={() => cancelEvent.mutate()}>
                  Yes, cancel event
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(false)}>
                  Keep
                </Button>
              </span>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmCancel(true)}>
                <Ban className="mr-1 h-4 w-4" /> Cancel event
              </Button>
            ))}
        </div>
      </div>
    </Modal>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[var(--bg-secondary)] p-3">
      <p className="text-xs text-[var(--text-tertiary)]">{label}</p>
      <p className="text-lg font-semibold text-[var(--text-primary)]">{value}</p>
    </div>
  )
}

