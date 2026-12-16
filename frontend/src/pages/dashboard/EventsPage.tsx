import { FormEvent, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { format } from 'date-fns'
import {
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  MapPin,
  Minus,
  PartyPopper,
  Plus,
  Ticket,
  Users,
} from 'lucide-react'
import { eventsApi, getErrorMessage, usersApi } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { UserRole, VenueType } from '@/utils/constants'
import { compressImage, IMAGE_TYPES } from '@/utils/files'
import type { CampusEvent, EventRegistration } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { EventSlip } from '@/components/events/EventSlip'
import { cn } from '@/lib/cn'

const MAX_TICKETS = 5
const PHONE_RE = /^\+?[0-9][0-9\s-]{6,18}$/
const NAME_RE = /^[\p{L}][\p{L} .'-]{1,99}$/u

type VenueFilter = 'ALL' | 'UNIVERSITY' | 'CITY'

const REG_LABEL: Record<string, { text: string; variant: 'success' | 'warning' | 'info' | 'default' }> = {
  REGISTERED: { text: 'Ticket confirmed', variant: 'success' },
  PAYMENT_PENDING: { text: 'Payment due', variant: 'warning' },
  AWAITING_APPROVAL: { text: 'Payment under review', variant: 'info' },
  WAITLISTED: { text: 'Waitlisted', variant: 'default' },
}

const fee = (e: CampusEvent) => Number(e.feeAmount ?? 0)
const isPaid = (e: CampusEvent) => Boolean(e.isPaid) && fee(e) > 0
const pkr = (n: number) => `PKR ${n.toLocaleString()}`
const seatsLeftOf = (e: CampusEvent) => e.seatsLeft ?? Math.max(0, e.capacity - (e.registrationCount ?? 0))

export function EventsPage() {
  const { user } = useAppSelector((s) => s.auth)
  const canCreate = user?.role === UserRole.FACULTY || user?.role === UserRole.ADMIN
  const [venue, setVenue] = useState<VenueFilter>('ALL')
  const [search, setSearch] = useState('')
  const [openEvent, setOpenEvent] = useState<CampusEvent | null>(null)
  const [registering, setRegistering] = useState<CampusEvent | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  const events = useQuery({ queryKey: ['events', 'list'], queryFn: () => eventsApi.getAll({ page: 1, limit: 50 }) })
  const regs = useQuery({ queryKey: ['events', 'my-registrations'], queryFn: eventsApi.getMyRegistrations })

  const regByEvent = useMemo(() => {
    const m = new Map<string, EventRegistration>()
    for (const r of regs.data ?? []) if (r.status !== 'CANCELLED') m.set(r.eventId, r)
    return m
  }, [regs.data])

  const list = (events.data?.data ?? [])
    .filter((e) => (venue === 'ALL' ? true : venue === 'CITY' ? e.venueType === VenueType.CITY || e.venueType === 'CITY' : e.venueType !== 'CITY'))
    .filter((e) => {
      const q = search.trim().toLowerCase()
      return !q || `${e.title} ${e.description} ${e.location}`.toLowerCase().includes(q)
    })
    // Upcoming first (soonest at the top), finished events at the end.
    .sort((a, b) => Number(hasEnded(a)) - Number(hasEnded(b)) || +new Date(a.startTime) - +new Date(b.startTime))

  // Keep the open detail view in sync with refreshed data.
  const liveOpen = openEvent ? (events.data?.data ?? []).find((e) => e.id === openEvent.id) ?? openEvent : null

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Events</h1>
          <p className="text-[var(--text-secondary)]">Open an event for details, then book your tickets.</p>
        </div>
        {canCreate && (
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="mr-2 h-4 w-4" /> Create event
          </Button>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['ALL', 'All'],
            ['UNIVERSITY', 'On campus'],
            ['CITY', 'In Islamabad'],
          ] as const
        ).map(([value, label]) => (
          <Button key={value} size="sm" variant={venue === value ? 'primary' : 'secondary'} onClick={() => setVenue(value)}>
            {label}
          </Button>
        ))}
        <input
          aria-label="Search events"
          placeholder="Search events"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="ml-auto w-full rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-1.5 text-sm text-[var(--text-primary)] sm:w-56"
        />
      </div>

      {events.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={PartyPopper} title="No events found" description="Campus events will show up here." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Events">
          {list.map((e) => (
            <li key={e.id}>
              <EventCard event={e} registration={regByEvent.get(e.id)} onOpen={() => setOpenEvent(e)} />
            </li>
          ))}
        </ul>
      )}

      {liveOpen && (
        <EventDetail
          event={liveOpen}
          registration={regByEvent.get(liveOpen.id)}
          onClose={() => setOpenEvent(null)}
          onRegister={() => setRegistering(liveOpen)}
        />
      )}

      {registering && <RegistrationFlow event={registering} onClose={() => setRegistering(null)} />}

      {canCreate && <CreateEventModal open={showCreate} onClose={() => setShowCreate(false)} />}
    </div>
  )
}

// ---------------------------------------------------------------- card

function SeatBar({ event }: { event: CampusEvent }) {
  const left = seatsLeftOf(event)
  const pct = event.capacity ? Math.min(100, ((event.capacity - left) / event.capacity) * 100) : 100
  const low = left > 0 && left <= Math.max(5, event.capacity * 0.1)
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className={cn('font-medium', left === 0 ? 'text-red-500' : low ? 'text-amber-500' : 'text-[var(--text-secondary)]')}>
          {left === 0 ? 'Sold out · waitlist open' : `${left}/${event.capacity} seats left`}
        </span>
        <span className="text-[var(--text-tertiary)]">{Math.round(pct)}% booked</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-tertiary)]" aria-hidden="true">
        <div
          className={cn('h-full rounded-full', left === 0 ? 'bg-red-500' : low ? 'bg-amber-500' : 'bg-brand-primary')}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function Poster({ event, className }: { event: CampusEvent; className?: string }) {
  if (event.posterUrl) {
    return <img src={event.posterUrl} alt={`${event.title} poster`} className={cn('w-full object-cover', className)} />
  }
  return (
    <div className={cn('flex w-full items-center justify-center bg-gradient-to-br from-brand-primary/80 to-brand-secondary/80', className)}>
      <PartyPopper className="h-10 w-10 text-white/80" />
    </div>
  )
}

/** The organiser's own event before an admin has approved it. */
function underReview(event: CampusEvent) {
  return !!event.moderationStatus && event.moderationStatus !== 'APPROVED'
}

function hasEnded(event: CampusEvent) {
  return event.status === 'CANCELLED' || event.status === 'COMPLETED' || new Date(event.endTime) < new Date()
}

function EventCard({
  event,
  registration,
  onOpen,
}: {
  event: CampusEvent
  registration?: EventRegistration
  onOpen: () => void
}) {
  const start = new Date(event.startTime)
  const reg = registration ? REG_LABEL[registration.status] : undefined
  const ended = hasEnded(event)
  return (
    <Card className={cn('flex h-full flex-col overflow-hidden p-0', ended && 'opacity-70')}>
      <button type="button" onClick={onOpen} className="relative block text-left" aria-label={`Open ${event.title}`}>
        <Poster event={event} className="h-40" />
        <span className="absolute left-3 top-3 rounded-lg bg-black/70 px-2 py-1 text-center text-white">
          <span className="block text-[10px] font-semibold uppercase">{format(start, 'MMM')}</span>
          <span className="block text-lg font-bold leading-none">{format(start, 'd')}</span>
        </span>
        <span className="absolute right-3 top-3">
          {underReview(event) ? (
            <Badge variant="warning">{event.moderationStatus === 'REJECTED' ? 'Not approved' : 'Under review'}</Badge>
          ) : ended ? (
            <Badge>{event.status === 'CANCELLED' ? 'Cancelled' : 'Ended'}</Badge>
          ) : (
            <Badge variant={isPaid(event) ? 'warning' : 'success'}>{isPaid(event) ? pkr(fee(event)) : 'Free'}</Badge>
          )}
        </span>
      </button>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <button type="button" onClick={onOpen} className="text-left font-semibold text-[var(--text-primary)] hover:underline">
            {event.title}
          </button>
          <p className="mt-1 flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
            <CalendarDays className="h-3.5 w-3.5" /> {format(start, 'EEE d MMM, h:mm a')}
          </p>
          <p className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
            <MapPin className="h-3.5 w-3.5" /> {event.location}
          </p>
        </div>
        {!ended && <SeatBar event={event} />}
        <div className="mt-auto flex items-center justify-between gap-2">
          {reg ? <Badge variant={reg.variant}>{reg.text}</Badge> : <span />}
          <Button size="sm" variant={reg || ended ? 'secondary' : 'primary'} onClick={onOpen}>
            {reg ? 'View' : ended ? 'Details' : 'Details & tickets'}
          </Button>
        </div>
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------- detail

function EventDetail({
  event,
  registration,
  onClose,
  onRegister,
}: {
  event: CampusEvent
  registration?: EventRegistration
  onClose: () => void
  onRegister: () => void
}) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const { user } = useAppSelector((s) => s.auth)
  const [showTicket, setShowTicket] = useState(false)
  const [payFor, setPayFor] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const ended = hasEnded(event)

  const cancel = useMutation({
    mutationFn: () => eventsApi.cancelRegistration(event.id),
    onSuccess: () => {
      setConfirmCancel(false)
      dispatch(addToast({ type: 'success', message: 'Registration cancelled' }))
      queryClient.invalidateQueries({ queryKey: ['events'] })
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const download = async () => {
    if (!registration) return
    setDownloading(true)
    try {
      await eventsApi.downloadSlip(registration.id)
    } catch (e) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(e) }))
    } finally {
      setDownloading(false)
    }
  }

  const reg = registration ? REG_LABEL[registration.status] : undefined

  return (
    <>
      <Modal open onClose={onClose} title={event.title} size="lg">
        <div className="space-y-5">
          {event.posterUrl ? (
            <a href={event.posterUrl} target="_blank" rel="noreferrer" title="Open full poster">
              <Poster event={event} className="max-h-80 rounded-lg object-contain bg-black/5" />
            </a>
          ) : (
            <Poster event={event} className="h-32 rounded-lg" />
          )}

          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <Info icon={CalendarDays} label="When">
              {format(new Date(event.startTime), 'EEEE d MMMM, h:mm a')} – {format(new Date(event.endTime), 'h:mm a')}
            </Info>
            <Info icon={MapPin} label="Where">
              {event.location}
              {event.city ? `, ${event.city}` : ''}
            </Info>
            <Info icon={Ticket} label="Ticket price">
              {isPaid(event) ? `${pkr(fee(event))} per ticket` : 'Free'}
            </Info>
            <Info icon={Users} label="Organiser">
              {event.createdBy?.name ?? 'UniServe'}
            </Info>
          </div>

          <SeatBar event={event} />

          <p className="whitespace-pre-line text-sm text-[var(--text-secondary)]">{event.description}</p>

          {event.externalLink && (
            <a
              href={event.externalLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary hover:underline"
            >
              <ExternalLink className="h-4 w-4" /> More information
            </a>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] pt-4">
            {registration && reg ? (
              <>
                <div className="text-sm">
                  <Badge variant={reg.variant}>{reg.text}</Badge>
                  <span className="ml-2 text-[var(--text-secondary)]">
                    {registration.ticketQuantity ?? 1} ticket{(registration.ticketQuantity ?? 1) > 1 ? 's' : ''}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {registration.status === 'PAYMENT_PENDING' && <Button onClick={() => setPayFor(true)}>Pay now</Button>}
                  {(registration.status === 'REGISTERED' || registration.status === 'WAITLISTED') && (
                    <Button variant="secondary" onClick={() => setShowTicket(true)}>
                      <Ticket className="mr-1 h-4 w-4" /> View ticket
                    </Button>
                  )}
                  {!ended &&
                    (confirmCancel ? (
                      <span className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        Give up {(registration.ticketQuantity ?? 1) > 1 ? 'these tickets' : 'this ticket'}?
                        <Button size="sm" variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
                          Yes, cancel
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(false)}>
                          Keep
                        </Button>
                      </span>
                    ) : (
                      <Button variant="ghost" onClick={() => setConfirmCancel(true)}>
                        Cancel registration
                      </Button>
                    ))}
                </div>
              </>
            ) : underReview(event) ? (
              <p className="text-sm text-amber-600">
                {event.moderationStatus === 'REJECTED'
                  ? 'An admin did not approve this event, so it is not listed for students.'
                  : 'Only you can see this event until an admin approves it. Booking opens after approval.'}
              </p>
            ) : ended ? (
              <p className="text-sm text-[var(--text-tertiary)]">Registration is closed for this event.</p>
            ) : (
              <>
                <p className="text-sm text-[var(--text-secondary)]">
                  {seatsLeftOf(event) === 0 ? 'Sold out. You can join the waitlist.' : 'Seats are held as soon as you register.'}
                </p>
                <Button onClick={onRegister}>
                  <Ticket className="mr-1 h-4 w-4" /> {seatsLeftOf(event) === 0 ? 'Join waitlist' : 'Book tickets'}
                </Button>
              </>
            )}
          </div>
        </div>
      </Modal>

      {showTicket && registration && (
        <Modal open onClose={() => setShowTicket(false)} title="Your ticket" description="Show this at the entrance" size="md">
          <EventSlip event={event} registration={registration} user={user} downloading={downloading} onDownload={download} />
        </Modal>
      )}

      {payFor && registration && (
        <Modal open onClose={() => setPayFor(false)} title="Complete payment" size="md">
          <PaymentStep event={event} registration={registration} onDone={() => setPayFor(false)} />
        </Modal>
      )}
    </>
  )
}

function Info({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
      <div>
        <p className="text-xs text-[var(--text-tertiary)]">{label}</p>
        <p className="text-[var(--text-primary)]">{children}</p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- registration

function RegistrationFlow({ event, onClose }: { event: CampusEvent; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const { user } = useAppSelector((s) => s.auth)
  const profile = useQuery({ queryKey: ['profile'], queryFn: usersApi.getProfile })
  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState('')
  const [qty, setQty] = useState(1)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [registration, setRegistration] = useState<EventRegistration | null>(null)

  useEffect(() => {
    if (profile.data?.phone && !phone) setPhone(profile.data.phone)
  }, [profile.data?.phone]) // eslint-disable-line react-hooks/exhaustive-deps

  const left = seatsLeftOf(event)
  const waitlist = left === 0
  const maxQty = waitlist ? MAX_TICKETS : Math.min(MAX_TICKETS, left)
  const total = fee(event) * qty

  const register = useMutation({
    mutationFn: () => eventsApi.register(event.id, { attendeeName: name.trim(), attendeePhone: phone.trim(), ticketQuantity: qty }),
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      setRegistration(r)
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!NAME_RE.test(name.trim())) errs.name = 'Enter the full name for the ticket (letters only)'
    if (!PHONE_RE.test(phone.trim())) errs.phone = 'Enter a valid phone number, e.g. 0300-1234567'
    if (qty < 1 || qty > maxQty) errs.qty = `Choose between 1 and ${maxQty} tickets`
    setErrors(errs)
    if (!Object.keys(errs).length) register.mutate()
  }

  const step = !registration ? 1 : registration.status === 'PAYMENT_PENDING' ? 2 : 3

  return (
    <Modal open onClose={onClose} title={`Book tickets · ${event.title}`} size="md">
      <ol className="mb-5 flex items-center gap-2 text-xs" aria-label="Steps">
        {['Details', isPaid(event) ? 'Payment' : null, 'Done'].filter(Boolean).map((label, i, arr) => {
          const n = i + 1
          const active = step === n || (step === 3 && n === arr.length)
          const done = step > n && !(step === 3 && n === arr.length)
          return (
            <li key={label} className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full font-semibold',
                  done ? 'bg-green-500 text-white' : active ? 'bg-brand-primary text-white' : 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]'
                )}
              >
                {done ? '✓' : n}
              </span>
              <span className={active ? 'font-medium text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'}>{label}</span>
              {i < arr.length - 1 && <span className="h-px w-6 bg-[var(--border-color)]" />}
            </li>
          )
        })}
      </ol>

      {step === 1 && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {waitlist && (
            <p className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-600 dark:text-amber-400">
              This event is full. You'll join the waitlist and get a seat if someone cancels.
            </p>
          )}
          <Input label="Name on ticket" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} error={errors.name} />
          <Input
            label="Phone number"
            type="tel"
            placeholder="0300-1234567"
            value={phone}
            maxLength={20}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
          />
          <div>
            <p className="mb-1.5 text-sm font-medium text-[var(--text-primary)]">Tickets</p>
            <div className="flex items-center gap-3">
              <Button type="button" variant="secondary" size="sm" aria-label="Fewer tickets" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)}>
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-8 text-center text-lg font-semibold text-[var(--text-primary)]" aria-live="polite">
                {qty}
              </span>
              <Button type="button" variant="secondary" size="sm" aria-label="More tickets" disabled={qty >= maxQty} onClick={() => setQty((q) => q + 1)}>
                <Plus className="h-4 w-4" />
              </Button>
              <span className="text-xs text-[var(--text-tertiary)]">
                max {maxQty}
                {!waitlist && ` · ${left} left`}
              </span>
            </div>
            {errors.qty && <p className="mt-1 text-sm text-red-500">{errors.qty}</p>}
          </div>
          <div className="flex items-center justify-between rounded-lg bg-[var(--bg-secondary)] p-3 text-sm">
            <span className="text-[var(--text-secondary)]">
              {qty} × {isPaid(event) ? pkr(fee(event)) : 'Free'}
            </span>
            <span className="text-base font-semibold text-[var(--text-primary)]">{isPaid(event) ? pkr(total) : 'Free'}</span>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={register.isPending}>
              {isPaid(event) && !waitlist ? 'Continue to payment' : waitlist ? 'Join waitlist' : 'Confirm booking'}
            </Button>
          </div>
        </form>
      )}

      {step === 2 && registration && (
        <PaymentStep event={event} registration={registration} onDone={(r) => setRegistration(r)} />
      )}

      {step === 3 && registration && (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-green-500" />
          <div>
            <p className="text-lg font-semibold text-[var(--text-primary)]">
              {registration.status === 'REGISTERED'
                ? 'You are booked!'
                : registration.status === 'WAITLISTED'
                  ? 'You are on the waitlist'
                  : 'Payment submitted'}
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              {registration.status === 'AWAITING_APPROVAL'
                ? 'An admin will confirm your payment. Your ticket appears here and in notifications once approved.'
                : registration.status === 'WAITLISTED'
                  ? 'We will notify you if a seat opens up.'
                  : 'Your ticket is ready. Open the event to view or download it.'}
            </p>
          </div>
          <Button onClick={onClose}>Done</Button>
        </div>
      )}
    </Modal>
  )
}

function PaymentStep({
  event,
  registration,
  onDone,
}: {
  event: CampusEvent
  registration: EventRegistration
  onDone: (r: EventRegistration) => void
}) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [qr, setQr] = useState('')
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')
  const qty = registration.ticketQuantity ?? 1
  const total = fee(event) * qty
  const merchant = event.raastMerchantId || 'UNISERVE-RAAST-001'
  const payRef = (registration.barcode ?? registration.id).slice(0, 16).toUpperCase()

  useEffect(() => {
    const payload = `RAAST|MERCHANT:${merchant}|AMOUNT:${total.toFixed(2)}|REF:${payRef}|PAYEE:UniServe Events`
    QRCode.toDataURL(payload, { width: 220, margin: 1 }).then(setQr).catch(() => setQr(''))
  }, [merchant, total, payRef])

  const done = (r: EventRegistration) => {
    queryClient.invalidateQueries({ queryKey: ['events'] })
    dispatch(addToast({ type: 'success', message: 'Payment submitted for admin approval' }))
    onDone(r)
  }

  const pay = useMutation({
    mutationFn: () => eventsApi.pay(event.id, { raastReference: reference.trim() }),
    onSuccess: done,
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })
  const simulate = useMutation({
    mutationFn: () => eventsApi.simulatePayment(registration.id),
    onSuccess: done,
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const ref = reference.trim()
    if (!/^[A-Za-z0-9\-_/]{6,100}$/.test(ref)) {
      return setError('Enter the transaction ID from your bank app (at least 6 letters or numbers)')
    }
    setError('')
    pay.mutate()
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="flex flex-col items-center gap-3 rounded-lg border border-[var(--border-color)] p-4 sm:flex-row sm:items-start">
        {qr ? (
          <img src={qr} alt="Raast payment QR code" className="h-44 w-44 rounded-md bg-white p-1" />
        ) : (
          <div className="h-44 w-44 animate-pulse rounded-md bg-[var(--bg-tertiary)]" />
        )}
        <div className="space-y-1 text-sm">
          <p className="text-2xl font-bold text-[var(--text-primary)]">{pkr(total)}</p>
          <p className="text-[var(--text-secondary)]">
            {qty} ticket{qty > 1 ? 's' : ''} × {pkr(fee(event))}
          </p>
          <p className="text-[var(--text-secondary)]">
            Merchant: <span className="font-mono text-[var(--text-primary)]">{merchant}</span>
          </p>
          <p className="text-[var(--text-secondary)]">
            Reference: <span className="font-mono text-[var(--text-primary)]">{payRef}</span>
          </p>
          <p className="pt-1 text-xs text-[var(--text-tertiary)]">
            Scan with your banking or JazzCash/Easypaisa app, pay, then enter the transaction ID below.
          </p>
        </div>
      </div>
      <Input
        label="Transaction ID"
        placeholder="e.g. RAAST-1712345678"
        value={reference}
        maxLength={100}
        onChange={(e) => setReference(e.target.value)}
        error={error}
      />
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" loading={simulate.isPending} onClick={() => simulate.mutate()}>
          Demo: simulate payment
        </Button>
        <Button type="submit" loading={pay.isPending}>
          I have paid · Submit
        </Button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------- create (faculty/admin)

export function CreateEventModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const blank = {
    title: '',
    description: '',
    location: '',
    startTime: '',
    endTime: '',
    capacity: '100',
    isPaid: false,
    feeAmount: '',
    externalLink: '',
    posterUrl: '',
  }
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const create = useMutation({
    mutationFn: () =>
      eventsApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        capacity: Number(form.capacity),
        isPaid: form.isPaid,
        feeAmount: form.isPaid ? Number(form.feeAmount) : 0,
        ...(form.isPaid ? { raastMerchantId: 'UNISERVE-RAAST-001' } : {}),
        ...(form.posterUrl ? { posterUrl: form.posterUrl } : {}),
        ...(form.externalLink.trim() ? { externalLink: form.externalLink.trim() } : {}),
      }),
    onSuccess: (created) => {
      dispatch(
        addToast({
          type: 'success',
          message: created.moderationStatus === 'SPAM' ? 'Event created. Our AI held it for a quick check by an admin. You will be notified.' : 'Event published on the Events page.',
        })
      )
      queryClient.invalidateQueries({ queryKey: ['events'] })
      setForm(blank)
      onClose()
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const pickPoster = async (file?: File) => {
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) return setErrors((e) => ({ ...e, posterUrl: 'Use a PNG, JPG, GIF or WEBP image' }))
    try {
      const url = await compressImage(file, 1400)
      setForm((f) => ({ ...f, posterUrl: url }))
      setErrors((e) => ({ ...e, posterUrl: '' }))
    } catch (err) {
      setErrors((e) => ({ ...e, posterUrl: (err as Error).message }))
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (form.title.trim().length < 3) errs.title = 'At least 3 characters'
    if (form.description.trim().length < 10) errs.description = 'At least 10 characters'
    if (form.location.trim().length < 2) errs.location = 'Where is it?'
    if (!form.startTime) errs.startTime = 'Pick a start time'
    else if (new Date(form.startTime) < new Date()) errs.startTime = 'Start must be in the future'
    if (!form.endTime) errs.endTime = 'Pick an end time'
    else if (form.startTime && new Date(form.endTime) <= new Date(form.startTime)) errs.endTime = 'End must be after start'
    const cap = Number(form.capacity)
    if (!Number.isInteger(cap) || cap < 1 || cap > 10000) errs.capacity = 'Between 1 and 10,000'
    if (form.isPaid && !(Number(form.feeAmount) > 0)) errs.feeAmount = 'Enter a fee above 0'
    if (form.externalLink.trim() && !/^https?:\/\/\S+$/i.test(form.externalLink.trim())) errs.externalLink = 'Must start with https://'
    setErrors(errs)
    if (!Object.keys(errs).length) create.mutate()
  }

  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <Modal open={open} onClose={onClose} title="Create event" size="lg">
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2" noValidate>
        <Input label="Title" value={form.title} onChange={set('title')} error={errors.title} maxLength={200} />
        <Input label="Location" value={form.location} onChange={set('location')} error={errors.location} maxLength={200} />
        <Input label="Starts" type="datetime-local" value={form.startTime} onChange={set('startTime')} error={errors.startTime} />
        <Input label="Ends" type="datetime-local" value={form.endTime} onChange={set('endTime')} error={errors.endTime} />
        <Input label="Seats" type="number" min={1} value={form.capacity} onChange={set('capacity')} error={errors.capacity} />
        <div className="space-y-2">
          <label className="flex items-center gap-2 pt-7 text-sm text-[var(--text-primary)]">
            <input type="checkbox" checked={form.isPaid} onChange={(e) => setForm((f) => ({ ...f, isPaid: e.target.checked }))} />
            Paid event
          </label>
          {form.isPaid && (
            <Input label="Fee per ticket (PKR)" type="number" min={1} value={form.feeAmount} onChange={set('feeAmount')} error={errors.feeAmount} />
          )}
        </div>
        <div className="md:col-span-2">
          <Textarea label="Description" rows={4} value={form.description} onChange={set('description')} error={errors.description} maxLength={5000} />
        </div>
        <Input label="Link (optional)" placeholder="https://…" value={form.externalLink} onChange={set('externalLink')} error={errors.externalLink} />
        <div>
          <p className="mb-1.5 text-sm font-medium text-[var(--text-primary)]">Poster (optional)</p>
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-[var(--border-color)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:border-brand-primary">
            <ImagePlus className="h-4 w-4" /> {form.posterUrl ? 'Change poster' : 'Upload image'}
            <input type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" onChange={(e) => pickPoster(e.target.files?.[0])} />
          </label>
          {errors.posterUrl && <p className="mt-1 text-sm text-red-500">{errors.posterUrl}</p>}
        </div>
        {form.posterUrl && <img src={form.posterUrl} alt="Poster preview" className="max-h-48 rounded-md object-contain md:col-span-2" />}
        <div className="flex justify-end gap-2 md:col-span-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Create event
          </Button>
        </div>
      </form>
    </Modal>
  )
}
