import { useMemo, useState } from 'react'
import { useNow } from '@/hooks/useNow'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addDays, addMinutes, format, isSameDay, startOfDay } from 'date-fns'
import { Building2, CalendarDays, CheckCircle2, Clock, Plus, Users, XCircle } from 'lucide-react'
import { bookingsApi, facilitiesApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { Booking, Facility } from '@/types'
import { BookingStatus } from '@/utils/constants'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

/** How each status reads to the person who booked. */
const STATUS_META: Record<BookingStatus, { label: string; variant: 'warning' | 'success' | 'danger' | 'default' }> = {
  PENDING: { label: 'Awaiting approval', variant: 'warning' },
  APPROVED: { label: 'Confirmed', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
  CANCELLED: { label: 'Cancelled', variant: 'default' },
}

type Tab = 'upcoming' | 'past'

export function BookingsPage() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('upcoming')
  const [showForm, setShowForm] = useState(false)
  const [cancelling, setCancelling] = useState<Booking | null>(null)

  const bookings = useQuery({
    queryKey: ['bookings', 'mine'],
    queryFn: () => bookingsApi.getAll({ page: 1, limit: 100 }),
  })

  const cancel = useMutation({
    mutationFn: (id: string) => bookingsApi.cancel(id),
    onSuccess: () => {
      dispatch(addToast({ type: 'success', message: 'Booking cancelled' }))
      setCancelling(null)
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const now = new Date(useNow())
  const items = bookings.data?.data ?? []
  const visible = items
    .filter((b) => (tab === 'upcoming' ? new Date(b.endTime) >= now : new Date(b.endTime) < now))
    .sort((a, b) =>
      tab === 'upcoming'
        ? +new Date(a.startTime) - +new Date(b.startTime)
        : +new Date(b.startTime) - +new Date(a.startTime)
    )
  const pendingCount = items.filter((b) => b.status === 'PENDING' && new Date(b.endTime) >= now).length

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Bookings</h1>
          <p className="text-[var(--text-secondary)]">
            Book a room or facility. Requests are confirmed once an admin approves them.
          </p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="mr-2 h-4 w-4" /> Book a facility
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Booking period">
        {(['upcoming', 'past'] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
              tab === t
                ? 'bg-brand-primary text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
            )}
          >
            {t === 'upcoming' ? 'Upcoming' : 'Past'}
          </button>
        ))}
        {pendingCount > 0 && (
          <span className="ml-auto text-sm text-[var(--text-tertiary)]">
            {pendingCount} awaiting admin approval
          </span>
        )}
      </div>

      {bookings.isLoading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : bookings.isError ? (
        <EmptyState icon={XCircle} title="Could not load bookings" description={getErrorMessage(bookings.error)} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={tab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}
          description="Pick a facility, a day and a free time slot to send a request."
          action={tab === 'upcoming' ? { label: 'Book a facility', onClick: () => setShowForm(true) } : undefined}
        />
      ) : (
        <ul className="space-y-3" aria-label="Your bookings">
          {visible.map((b) => {
            const meta = STATUS_META[b.status] ?? STATUS_META.PENDING
            const canCancel =
              (b.status === 'PENDING' || b.status === 'APPROVED') && new Date(b.startTime) > now
            return (
              <li key={b.id}>
                <Card className="p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-3">
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
                        <span className="text-[10px] font-semibold uppercase">{format(new Date(b.startTime), 'MMM')}</span>
                        <span className="text-lg font-bold leading-none">{format(new Date(b.startTime), 'd')}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--text-primary)]">{b.facility?.name ?? 'Facility'}</p>
                        <p className="flex items-center gap-1 text-sm text-[var(--text-secondary)]">
                          <Clock className="h-3.5 w-3.5" />
                          {format(new Date(b.startTime), 'EEE d MMM, h:mm a')} – {format(new Date(b.endTime), 'h:mm a')}
                        </p>
                        <p className="mt-1 text-sm text-[var(--text-tertiary)]">{b.purpose}</p>
                        {b.status === 'REJECTED' && b.rejectionReason && (
                          <p className="mt-1 text-sm text-red-500">Reason: {b.rejectionReason}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      {canCancel && (
                        <Button size="sm" variant="ghost" onClick={() => setCancelling(b)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      <BookingWizard open={showForm} onClose={() => setShowForm(false)} />

      <Modal open={!!cancelling} onClose={() => setCancelling(null)} title="Cancel this booking?" size="sm">
        {cancelling && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              {cancelling.facility?.name} on {format(new Date(cancelling.startTime), 'EEE d MMM, h:mm a')}. The slot
              becomes free for others.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setCancelling(null)}>
                Keep it
              </Button>
              <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate(cancelling.id)}>
                Cancel booking
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Booking wizard: facility → day → start time → duration → purpose
// ---------------------------------------------------------------------------

const DURATIONS = [1, 1.5, 2, 3, 4]
const SLOT_MINUTES = 30
const MIN_LEAD_MINUTES = 30

function overlaps(start: Date, end: Date, busy: Array<{ startTime: string; endTime: string }>) {
  return busy.some((b) => new Date(b.startTime) < end && new Date(b.endTime) > start)
}

function durationLabel(h: number) {
  return h === 1 ? '1 hour' : `${h} hours`
}

function BookingWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [facilityId, setFacilityId] = useState('')
  const [day, setDay] = useState<Date>(() => startOfDay(new Date()))
  const [start, setStart] = useState<Date | null>(null)
  const [hours, setHours] = useState<number | null>(null)
  const [purpose, setPurpose] = useState('')
  const [purposeError, setPurposeError] = useState('')

  const facilities = useQuery({
    queryKey: ['facilities', 'available'],
    queryFn: () => facilitiesApi.getAll(true),
    enabled: open,
  })
  const facilityList: Facility[] = facilities.data ?? []
  const effectiveFacilityId = facilityId || facilityList[0]?.id || ''
  const facility = facilityList.find((f) => f.id === effectiveFacilityId)

  const dateKey = format(day, 'yyyy-MM-dd')
  const slots = useQuery({
    queryKey: ['bookings', 'day-slots', effectiveFacilityId, dateKey],
    queryFn: () => bookingsApi.getDaySlots(effectiveFacilityId, dateKey),
    enabled: open && !!effectiveFacilityId,
    staleTime: 15_000,
  })

  const openHour = slots.data?.openHour ?? 8
  const closeHour = slots.data?.closeHour ?? 21
  const maxHours = slots.data?.maxHours ?? 4
  const busy = useMemo(() => slots.data?.busy ?? [], [slots.data])
  const closing = useMemo(() => {
    const c = new Date(day)
    c.setHours(closeHour, 0, 0, 0)
    return c
  }, [day, closeHour])

  const nowTs = useNow()
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(startOfDay(new Date(nowTs)), i)), [nowTs])

  /** Every half-hour start between opening and (closing − 1h). */
  const startSlots = useMemo(() => {
    const out: Array<{ time: Date; state: 'free' | 'booked' | 'short' | 'past' }> = []
    const earliest = addMinutes(new Date(nowTs), MIN_LEAD_MINUTES)
    for (let t = new Date(day.getFullYear(), day.getMonth(), day.getDate(), openHour); addMinutes(t, 60) <= closing; t = addMinutes(t, SLOT_MINUTES)) {
      const state =
        t < earliest
          ? 'past'
          : overlaps(t, addMinutes(t, SLOT_MINUTES), busy)
            ? 'booked'
            : overlaps(t, addMinutes(t, 60), busy)
              ? 'short' // free, but less than the 1-hour minimum before the next booking
              : 'free'
      out.push({ time: t, state })
    }
    return out
  }, [day, openHour, closing, busy, nowTs])

  const durationOptions = DURATIONS.filter((h) => h <= maxHours).map((h) => {
    if (!start) return { h, ok: false }
    const end = addMinutes(start, h * 60)
    return { h, ok: end <= closing && !overlaps(start, end, busy) }
  })

  const end = start && hours ? addMinutes(start, hours * 60) : null

  // Live server-side confirmation of the exact slot before submitting.
  const check = useQuery({
    queryKey: ['bookings', 'availability', effectiveFacilityId, start?.toISOString(), end?.toISOString()],
    queryFn: () =>
      bookingsApi.checkAvailability({
        facilityId: effectiveFacilityId,
        startTime: start!.toISOString(),
        endTime: end!.toISOString(),
      }),
    enabled: open && !!start && !!end && !!effectiveFacilityId,
    staleTime: 0,
  })

  const reset = () => {
    setStart(null)
    setHours(null)
    setPurpose('')
    setPurposeError('')
  }

  const create = useMutation({
    mutationFn: () =>
      bookingsApi.create({
        facilityId: effectiveFacilityId,
        startTime: start!.toISOString(),
        endTime: end!.toISOString(),
        purpose: purpose.trim(),
      }),
    onSuccess: (booking) => {
      dispatch(
        addToast({
          type: 'success',
          message:
            booking.status === BookingStatus.APPROVED
              ? 'Booking confirmed. The slot was free, so it was approved instantly.'
              : 'Request sent. Long or unusual bookings are checked by an admin; you will be notified.',
        })
      )
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      reset()
      onClose()
    },
    onError: (e) => {
      dispatch(addToast({ type: 'error', message: getErrorMessage(e) }))
      queryClient.invalidateQueries({ queryKey: ['bookings', 'day-slots'] })
    },
  })

  const submit = () => {
    const p = purpose.trim()
    if (p.length < 5) return setPurposeError('Describe the purpose in at least 5 characters')
    if (p.length > 500) return setPurposeError('Keep the purpose under 500 characters')
    setPurposeError('')
    create.mutate()
  }

  const pickDay = (d: Date) => {
    setDay(startOfDay(d))
    setStart(null)
    setHours(null)
  }

  const available = check.data?.available
  const freeCount = startSlots.filter((s) => s.state === 'free').length

  return (
    <Modal
      open={open}
      onClose={() => {
        reset()
        onClose()
      }}
      title="Book a facility"
      description="Choose a day, then a free start time and how long you need it."
      size="lg"
    >
      <div className="space-y-6">
        {/* 1. Facility */}
        <section className="space-y-2">
          <StepLabel n={1} text="Facility" />
          {facilities.isLoading ? (
            <p className="text-sm text-[var(--text-tertiary)]">Loading facilities…</p>
          ) : facilityList.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No facilities are open for booking right now.</p>
          ) : (
            <>
              <Select
                aria-label="Facility"
                value={effectiveFacilityId}
                onChange={(e) => {
                  setFacilityId(e.target.value)
                  setStart(null)
                  setHours(null)
                }}
                options={facilityList.map((f) => ({
                  value: f.id,
                  label: `${f.name}${f.building || f.location ? ` · ${f.building || f.location}` : ''}`,
                }))}
              />
              {facility && (
                <p className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-tertiary)]">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" /> {facility.type?.replace(/_/g, ' ').toLowerCase()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> seats {facility.capacity}
                  </span>
                </p>
              )}
            </>
          )}
        </section>

        {/* 2. Day */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StepLabel n={2} text="Day" />
            <label className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              Other date
              <input
                type="date"
                className="rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1 text-sm text-[var(--text-primary)]"
                min={format(nowTs, 'yyyy-MM-dd')}
                max={format(addDays(nowTs, 120), 'yyyy-MM-dd')}
                value={dateKey}
                onChange={(e) => {
                  if (!e.target.value) return
                  const [y, m, d] = e.target.value.split('-').map(Number)
                  pickDay(new Date(y, m - 1, d))
                }}
              />
            </label>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" role="listbox" aria-label="Choose a day">
            {days.map((d) => {
              const selected = isSameDay(d, day)
              return (
                <button
                  key={d.toISOString()}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => pickDay(d)}
                  className={cn(
                    'flex w-14 shrink-0 flex-col items-center rounded-lg border px-2 py-2 text-center transition-colors',
                    selected
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:border-brand-primary'
                  )}
                >
                  <span className="text-[11px] uppercase">{isSameDay(d, new Date()) ? 'Today' : format(d, 'EEE')}</span>
                  <span className="text-lg font-bold leading-tight">{format(d, 'd')}</span>
                  <span className="text-[11px]">{format(d, 'MMM')}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 3. Start time */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StepLabel n={3} text={`Start time · ${format(day, 'EEEE d MMMM')}`} />
            <div className="flex items-center gap-3 text-xs text-[var(--text-tertiary)]">
              <Legend className="border-[var(--border-color)]" text="Free" />
              <Legend className="border-red-500/40 bg-red-500/10" text="Booked" />
              <Legend className="border-dashed border-amber-500/50" text="Under 1 h free" />
              <Legend className="border-transparent bg-[var(--bg-tertiary)]" text="Passed" />
            </div>
          </div>
          {slots.isLoading ? (
            <p className="text-sm text-[var(--text-tertiary)]">Checking which times are free…</p>
          ) : slots.isError ? (
            <p className="text-sm text-red-500">{getErrorMessage(slots.error)}</p>
          ) : freeCount === 0 ? (
            <p className="rounded-lg bg-[var(--bg-tertiary)] p-3 text-sm text-[var(--text-secondary)]">
              No free times left on this day. Try another day or facility.
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6" role="listbox" aria-label="Start times">
              {startSlots.map(({ time, state }) => {
                const selected = !!start && +start === +time
                return (
                  <button
                    key={time.toISOString()}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={state !== 'free'}
                    title={
                      state === 'booked'
                        ? 'Already booked'
                        : state === 'short'
                          ? 'Free, but less than 1 hour before the next booking'
                          : state === 'past'
                            ? 'Time has passed'
                            : 'Free'
                    }
                    onClick={() => {
                      setStart(time)
                      setHours(null)
                    }}
                    className={cn(
                      'rounded-md border px-1 py-2 text-sm font-medium transition-colors',
                      state === 'free' &&
                        !selected &&
                        'border-[var(--border-color)] text-[var(--text-primary)] hover:border-brand-primary',
                      selected && 'border-brand-primary bg-brand-primary text-white',
                      state === 'booked' && 'cursor-not-allowed border-red-500/40 bg-red-500/10 text-red-500/70 line-through',
                      state === 'short' && 'cursor-not-allowed border-dashed border-amber-500/50 text-amber-600/70',
                      state === 'past' && 'cursor-not-allowed border-transparent bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]'
                    )}
                  >
                    {format(time, 'h:mm a')}
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* 4. Duration */}
        {start && (
          <section className="space-y-2">
            <StepLabel n={4} text="How long?" />
            <div className="flex flex-wrap gap-2" role="listbox" aria-label="Duration">
              {durationOptions.map(({ h, ok }) => (
                <button
                  key={h}
                  type="button"
                  role="option"
                  aria-selected={hours === h}
                  disabled={!ok}
                  onClick={() => setHours(h)}
                  title={ok ? undefined : 'Runs into another booking or closing time'}
                  className={cn(
                    'rounded-full border px-4 py-1.5 text-sm transition-colors',
                    hours === h
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : ok
                        ? 'border-[var(--border-color)] text-[var(--text-primary)] hover:border-brand-primary'
                        : 'cursor-not-allowed border-transparent bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]'
                  )}
                >
                  {durationLabel(h)}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 5. Summary + purpose */}
        {start && end && (
          <section className="space-y-3">
            <div
              className={cn(
                'flex items-start gap-3 rounded-lg border p-3 text-sm',
                available === false
                  ? 'border-red-500/40 bg-red-500/10'
                  : available
                    ? 'border-green-500/40 bg-green-500/10'
                    : 'border-[var(--border-color)]'
              )}
              role="status"
            >
              {available === false ? (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
              ) : (
                <CheckCircle2 className={cn('mt-0.5 h-5 w-5 shrink-0', available ? 'text-green-500' : 'text-[var(--text-tertiary)]')} />
              )}
              <div>
                <p className="font-medium text-[var(--text-primary)]">
                  {facility?.name} · {format(start, 'EEE d MMM')}, {format(start, 'h:mm a')} – {format(end, 'h:mm a')}
                </p>
                <p className="text-[var(--text-secondary)]">
                  {check.isFetching
                    ? 'Checking availability…'
                    : available === false
                      ? 'Someone just booked part of this time. Pick another slot.'
                      : available
                        ? 'Available. Your request goes to the admin for approval.'
                        : ''}
                </p>
              </div>
            </div>
            <Textarea
              label="Purpose"
              rows={3}
              maxLength={500}
              placeholder="e.g. FYP group meeting, 6 people"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              error={purposeError}
            />
          </section>
        )}

        <div className="flex justify-end gap-2 border-t border-[var(--border-color)] pt-4">
          <Button
            variant="secondary"
            onClick={() => {
              reset()
              onClose()
            }}
          >
            Cancel
          </Button>
          <Button onClick={submit} loading={create.isPending} disabled={!start || !end || available === false || check.isFetching}>
            Send request
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function StepLabel({ n, text }: { n: number; text: string }) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary/15 text-xs text-brand-primary">
        {n}
      </span>
      {text}
    </h3>
  )
}

function Legend({ className, text }: { className: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn('h-3 w-3 rounded-sm border', className)} />
      {text}
    </span>
  )
}
