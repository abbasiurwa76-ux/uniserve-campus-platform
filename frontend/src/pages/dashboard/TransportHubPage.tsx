import { FormEvent, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { ArrowRight, Bot, Bus, Car, Check, Clock, MapPin, MessageCircle, Pause, Pencil, Phone, Play, Plus, Search, Users, X } from 'lucide-react'
import { commuteApi, getErrorMessage, usersApi } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { BusRoute, RidePost, RidePostType } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import { VehicleRequestsPanel } from './TransportPage'
import { BusRouteForm } from '@/features/transport/BusRouteForm'

type Tab = 'buses' | 'rides' | 'vehicle'

const TABS: Array<{ id: Tab; label: string; icon: typeof Bus }> = [
  { id: 'buses', label: 'University buses', icon: Bus },
  { id: 'rides', label: 'Ride sharing', icon: Car },
  { id: 'vehicle', label: 'Vehicle requests', icon: Users },
]

/** "07:05" → "7:05 AM" */
function to12h(hhmm?: string | null) {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

export function TransportHubPage() {
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'buses') as Tab

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Transport</h1>
        <p className="text-[var(--text-secondary)]">University bus timings, shared rides between students, and official vehicle requests.</p>
      </header>

      <div className="flex gap-1 overflow-x-auto rounded-lg bg-[var(--bg-tertiary)] p-1" role="tablist" aria-label="Transport sections">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setParams({ tab: id }, { replace: true })}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors',
              tab === id ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'buses' && <BusRoutesPanel />}
      {tab === 'rides' && <RideSharePanel />}
      {tab === 'vehicle' && <VehicleRequestsPanel />}
    </div>
  )
}

// ------------------------------------------------------------------ buses

export function BusRoutesPanel() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<BusRoute | 'new' | null>(null)
  const routes = useQuery({ queryKey: ['commute', 'bus-routes'], queryFn: commuteApi.busRoutes })
  const isManager = routes.data?.meta.isManager ?? false
  const toggle = useMutation({
    mutationFn: (r: BusRoute) => commuteApi.updateRoute(r.id, { isActive: !r.isActive }),
    onSuccess: (r) => {
      dispatch(addToast({ type: 'success', message: r.isActive ? `Route ${r.routeNumber} is running again` : `Route ${r.routeNumber} paused` }))
      queryClient.invalidateQueries({ queryKey: ['commute', 'bus-routes'] })
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })
  const term = q.trim().toLowerCase()
  const list = (routes.data?.data ?? []).filter(
    (r) => !term || r.name.toLowerCase().includes(term) || r.stops.some((s) => s.stop.toLowerCase().includes(term))
  )

  return (
    <section className="space-y-4" aria-label="University bus routes">
      <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
        <input
          aria-label="Find a stop"
          placeholder="Find your stop, e.g. Faizabad or Bahria"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)]"
        />
      </div>
        {isManager && (
          <Button onClick={() => setEditing('new')}>
            <Plus className="mr-1 h-4 w-4" /> Add route
          </Button>
        )}
      </div>

      {routes.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : routes.isError ? (
        <EmptyState icon={Bus} title="Could not load bus routes" description={getErrorMessage(routes.error)} />
      ) : list.length === 0 ? (
        <EmptyState icon={Bus} title="No route stops there" description="Try another area, or check Ride sharing for students coming from your side." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((r) => (
            <li key={r.id}>
              <BusRouteCard
                route={r}
                highlight={term}
                manage={
                  isManager ? (
                    <div className="mt-3 flex gap-2 border-t border-[var(--border-color)] pt-3">
                      <Button size="sm" variant="secondary" onClick={() => setEditing(r)}>
                        <Pencil className="mr-1 h-4 w-4" /> Edit
                      </Button>
                      <Button size="sm" variant="ghost" loading={toggle.isPending && toggle.variables?.id === r.id} onClick={() => toggle.mutate(r)}>
                        {r.isActive ? <Pause className="mr-1 h-4 w-4" /> : <Play className="mr-1 h-4 w-4" />}
                        {r.isActive ? 'Pause route' : 'Resume route'}
                      </Button>
                    </div>
                  ) : null
                }
              />
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-[var(--text-tertiary)]">Timings are set by the Transport office and can change on exam days and holidays.</p>
      {editing && <BusRouteForm route={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </section>
  )
}

function BusRouteCard({ route, highlight, manage }: { route: BusRoute; highlight: string; manage?: React.ReactNode }) {
  return (
    <Card className="h-full p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-primary text-lg font-bold text-white">{route.routeNumber}</span>
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{route.name}</p>
            <p className="text-xs text-[var(--text-tertiary)]">
              {route.operatingDays}
              {route.vehicleNumber ? ` · ${route.vehicleNumber}` : ''} · {route.seats} seats
            </p>
          </div>
        </div>
        {!route.isActive && <Badge variant="danger">Not running</Badge>}
      </div>

      <ol className="relative ml-5 mt-4 space-y-2 border-l-2 border-brand-primary/30 pl-4" aria-label="Morning stops">
        {route.stops.map((s, i) => {
          const hit = highlight && s.stop.toLowerCase().includes(highlight)
          const last = i === route.stops.length - 1
          return (
            <li key={`${s.stop}-${i}`} className="relative flex items-center justify-between gap-2 text-sm">
              <span
                className={cn(
                  'absolute -left-[23px] h-3 w-3 rounded-full border-2 border-[var(--bg-primary)]',
                  last ? 'bg-green-500' : hit ? 'bg-amber-500' : 'bg-brand-primary'
                )}
              />
              <span className={cn(hit ? 'font-semibold text-[var(--text-primary)]' : 'text-[var(--text-secondary)]')}>{s.stop}</span>
              <span className="font-mono text-xs text-[var(--text-primary)]">{to12h(s.time)}</span>
            </li>
          )
        })}
      </ol>

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-[var(--bg-secondary)] p-3 text-xs">
        <div>
          <p className="text-[var(--text-tertiary)]">Leaves campus</p>
          <p className="font-semibold text-[var(--text-primary)]">{to12h(route.returnDeparture)}</p>
        </div>
        <div>
          <p className="text-[var(--text-tertiary)]">Monthly fare</p>
          <p className="font-semibold text-[var(--text-primary)]">{route.farePerMonth ? `PKR ${route.farePerMonth.toLocaleString()}` : 'Free'}</p>
        </div>
      </div>
      {route.contactPhone && (
        <a href={`tel:${route.contactPhone}`} className="mt-3 inline-flex items-center gap-1 text-sm text-brand-primary hover:underline">
          <Phone className="h-4 w-4" /> Transport office {route.contactPhone}
        </a>
      )}
      {route.notes && <p className="mt-2 text-xs text-[var(--text-tertiary)]">{route.notes}</p>}
      {manage}
    </Card>
  )
}

// ------------------------------------------------------------------ ride sharing

type RideView = 'OFFER' | 'REQUEST' | 'MINE' | 'REVIEW'

const MOD_LABEL: Record<string, { text: string; variant: 'warning' | 'success' | 'danger' }> = {
  PENDING: { text: 'Under review', variant: 'warning' },
  AI_APPROVED: { text: 'Under review', variant: 'warning' },
  SPAM: { text: 'Under review', variant: 'warning' },
  APPROVED: { text: 'Published', variant: 'success' },
  REJECTED: { text: 'Not approved', variant: 'danger' },
}

function RideSharePanel() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [view, setView] = useState<RideView>('OFFER')
  const [area, setArea] = useState('')
  const [posting, setPosting] = useState<RidePostType | null>(null)
  // The bus-routes response tells us whether this user is Transport staff.
  const isManager = useQuery({ queryKey: ['commute', 'bus-routes'], queryFn: commuteApi.busRoutes }).data?.meta.isManager ?? false
  const pending = useQuery({ queryKey: ['commute', 'rides', 'pending'], queryFn: commuteApi.pendingRides, enabled: isManager })

  const rides = useQuery({
    queryKey: ['commute', 'rides', view, area.trim()],
    queryFn: () =>
      view === 'MINE' ? commuteApi.rides({ mine: true }) : commuteApi.rides({ type: view as RidePostType, area: area.trim() || undefined }),
    enabled: view !== 'REVIEW',
  })

  const close = useMutation({
    mutationFn: (id: string) => commuteApi.closeRide(id),
    onSuccess: () => {
      dispatch(addToast({ type: 'success', message: 'Post closed' }))
      queryClient.invalidateQueries({ queryKey: ['commute', 'rides'] })
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  return (
    <section className="space-y-4" aria-label="Ride sharing">
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[var(--text-secondary)]">
          Share a car or van with students from your area. Every post is checked by AI and the Transport office before it shows here.
        </p>
        <div className="flex shrink-0 gap-2">
          <Button size="sm" onClick={() => setPosting('OFFER')}>
            <Plus className="mr-1 h-4 w-4" /> Offer seats
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPosting('REQUEST')}>
            <Plus className="mr-1 h-4 w-4" /> Need a ride
          </Button>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['OFFER', 'Seats offered'],
            ['REQUEST', 'Rides wanted'],
            ['MINE', 'My posts'],
          ] as const
        ).map(([v, label]) => (
          <Button key={v} size="sm" variant={view === v ? 'primary' : 'secondary'} onClick={() => setView(v)}>
            {label}
          </Button>
        ))}
        {isManager && (
          <Button size="sm" variant={view === 'REVIEW' ? 'primary' : 'secondary'} onClick={() => setView('REVIEW')}>
            To review
            {!!pending.data?.length && <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 text-xs text-white">{pending.data.length}</span>}
          </Button>
        )}
        {(view === 'OFFER' || view === 'REQUEST') && (
          <input
            aria-label="Filter by area"
            placeholder="Filter by area, e.g. Bahria"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="ml-auto w-full rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-1.5 text-sm text-[var(--text-primary)] sm:w-60"
          />
        )}
      </div>

      {view === 'REVIEW' ? (
        <RideReviewList items={pending.data ?? []} loading={pending.isLoading} />
      ) : rides.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (rides.data ?? []).length === 0 ? (
        <EmptyState
          icon={Car}
          title={view === 'MINE' ? "You haven't posted yet" : view === 'OFFER' ? 'No seats offered yet' : 'No ride requests yet'}
          description="Post your route and timing so others can contact you."
          action={{ label: view === 'REQUEST' ? 'Need a ride' : 'Offer seats', onClick: () => setPosting(view === 'REQUEST' ? 'REQUEST' : 'OFFER') }}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {(rides.data ?? []).map((r) => (
            <li key={r.id}>
              <RideCard ride={r} onClose={() => close.mutate(r.id)} closing={close.isPending && close.variables === r.id} />
            </li>
          ))}
        </ul>
      )}

      {posting && (
        <RidePostModal
          type={posting}
          onClose={() => setPosting(null)}
          onPosted={() => {
            setPosting(null)
            setView('MINE')
          }}
        />
      )}
    </section>
  )
}

function RideCard({ ride, onClose, closing }: { ride: RidePost; onClose: () => void; closing: boolean }) {
  const offer = ride.type === 'OFFER'
  const mod = ride.moderationStatus ? MOD_LABEL[ride.moderationStatus] : undefined
  const waNumber = ride.contactPhone.replace(/\D/g, '').replace(/^0/, '92')
  return (
    <Card className={cn('h-full p-4', !ride.isActive && 'opacity-60')}>
      <div className="flex items-start justify-between gap-2">
        <Badge variant={offer ? 'success' : 'info'}>{offer ? `${ride.seats} seat${ride.seats > 1 ? 's' : ''} available` : `Needs ${ride.seats} seat${ride.seats > 1 ? 's' : ''}`}</Badge>
        <div className="flex items-center gap-2">
          {ride.isOwner && mod && <Badge variant={mod.variant}>{mod.text}</Badge>}
          {ride.isOwner && !ride.isActive && <Badge>Closed</Badge>}
        </div>
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-lg font-semibold text-[var(--text-primary)]">
        <MapPin className="h-4 w-4 text-brand-primary" /> {ride.fromArea} <ArrowRight className="h-4 w-4 text-[var(--text-tertiary)]" /> {ride.toArea}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
        <p className="flex items-center gap-1 text-[var(--text-secondary)]">
          <Clock className="h-4 w-4" /> Goes {to12h(ride.departureTime)}
        </p>
        <p className="flex items-center gap-1 text-[var(--text-secondary)]">
          <Clock className="h-4 w-4" /> {ride.returnTime ? `Returns ${to12h(ride.returnTime)}` : 'One way'}
        </p>
        <p className="text-[var(--text-tertiary)]">{ride.days}</p>
        {ride.costPerMonth != null && <p className="text-[var(--text-tertiary)]">PKR {ride.costPerMonth.toLocaleString()}/month</p>}
      </div>
      {ride.vehicle && <p className="mt-2 text-sm text-[var(--text-secondary)]">Vehicle: {ride.vehicle}</p>}
      {ride.notes && <p className="mt-1 text-sm text-[var(--text-tertiary)]">{ride.notes}</p>}
      {ride.isOwner && ride.rejectionReason && <p className="mt-2 text-sm text-red-500">Reason: {ride.rejectionReason}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3">
        <p className="text-xs text-[var(--text-tertiary)]">
          {ride.isOwner ? 'Your post' : ride.postedBy.name} · {formatDistanceToNow(new Date(ride.createdAt), { addSuffix: true })}
        </p>
        {ride.isOwner ? (
          ride.isActive && (
            <Button size="sm" variant="ghost" loading={closing} onClick={onClose}>
              <X className="mr-1 h-4 w-4" /> Close post
            </Button>
          )
        ) : (
          <div className="flex gap-2">
            <a href={`tel:${ride.contactPhone}`} className="inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] px-3 py-1.5 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]">
              <Phone className="h-4 w-4" /> {ride.contactPhone}
            </a>
            <a
              href={`https://wa.me/${waNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          </div>
        )}
      </div>
    </Card>
  )
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
const PHONE = /^\+?[0-9][0-9\s-]{6,18}$/

function RidePostModal({ type: initialType, onClose, onPosted }: { type: RidePostType; onClose: () => void; onPosted: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const profile = useQuery({ queryKey: ['profile'], queryFn: usersApi.getProfile })
  const [type, setType] = useState<RidePostType>(initialType)
  const [form, setForm] = useState({
    fromArea: '',
    toArea: 'Air University (E-9)',
    departureTime: '07:00',
    returnTime: '16:00',
    days: 'Mon-Fri',
    seats: '1',
    contactPhone: '',
    vehicle: '',
    costPerMonth: '',
    notes: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const phone = form.contactPhone || profile.data?.phone || ''

  const create = useMutation({
    mutationFn: () =>
      commuteApi.createRide({
        type,
        fromArea: form.fromArea.trim(),
        toArea: form.toArea.trim(),
        departureTime: form.departureTime,
        ...(form.returnTime ? { returnTime: form.returnTime } : {}),
        days: form.days,
        seats: Number(form.seats),
        contactPhone: phone.trim(),
        ...(type === 'OFFER' && form.vehicle.trim() ? { vehicle: form.vehicle.trim() } : {}),
        ...(form.costPerMonth ? { costPerMonth: Number(form.costPerMonth) } : {}),
        ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
      }),
    onSuccess: (post) => {
      dispatch(
        addToast({
          type: 'success',
          message:
            post.moderationStatus === 'SPAM'
              ? 'Posted. Our AI held it for the Transport office to check first.'
              : 'Posted. Your ride is now on the board.',
        })
      )
      queryClient.invalidateQueries({ queryKey: ['commute', 'rides'] })
      onPosted()
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (form.fromArea.trim().length < 2) errs.fromArea = 'Where do you start? e.g. Faisal Town'
    if (form.toArea.trim().length < 2) errs.toArea = 'Where to?'
    if (form.fromArea.trim().toLowerCase() === form.toArea.trim().toLowerCase()) errs.toArea = 'Must differ from the start'
    if (!HHMM.test(form.departureTime)) errs.departureTime = 'Pick a time'
    if (form.returnTime && (!HHMM.test(form.returnTime) || form.returnTime <= form.departureTime)) errs.returnTime = 'Must be after departure'
    const seats = Number(form.seats)
    if (!Number.isInteger(seats) || seats < 1 || seats > 8) errs.seats = '1 to 8'
    if (!PHONE.test(phone.trim())) errs.contactPhone = 'e.g. 0300-1234567'
    if (form.costPerMonth && !(Number(form.costPerMonth) >= 0 && Number(form.costPerMonth) <= 100000)) errs.costPerMonth = '0 to 100,000'
    setErrors(errs)
    if (!Object.keys(errs).length) create.mutate()
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <Modal open onClose={onClose} title={type === 'OFFER' ? 'Offer seats' : 'Ask for a ride'} size="lg">
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2" noValidate>
        <div className="flex gap-2 md:col-span-2" role="radiogroup" aria-label="Post type">
          {(['OFFER', 'REQUEST'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={cn(
                'flex-1 rounded-lg border-2 p-3 text-left text-sm',
                type === t ? 'border-brand-primary bg-brand-primary/10' : 'border-[var(--border-color)]'
              )}
            >
              <span className="block font-semibold text-[var(--text-primary)]">{t === 'OFFER' ? 'I have free seats' : 'I need a ride'}</span>
              <span className="text-xs text-[var(--text-tertiary)]">{t === 'OFFER' ? 'You drive or have a van' : 'Looking for someone on your route'}</span>
            </button>
          ))}
        </div>
        <Input label="From" placeholder="Faisal Town" value={form.fromArea} maxLength={120} onChange={set('fromArea')} error={errors.fromArea} />
        <Input label="To" value={form.toArea} maxLength={120} onChange={set('toArea')} error={errors.toArea} />
        <Input label="Departure" type="time" value={form.departureTime} onChange={set('departureTime')} error={errors.departureTime} />
        <Input label="Return (optional)" type="time" value={form.returnTime} onChange={set('returnTime')} error={errors.returnTime} />
        <Select
          label="Days"
          value={form.days}
          onChange={set('days')}
          options={['Mon-Fri', 'Mon-Sat', 'Daily', 'Weekends'].map((d) => ({ value: d, label: d }))}
        />
        <Input
          label={type === 'OFFER' ? 'Free seats' : 'Seats needed'}
          type="number"
          min={1}
          max={8}
          value={form.seats}
          onChange={set('seats')}
          error={errors.seats}
        />
        <Input label="Phone" type="tel" placeholder="0300-1234567" value={phone} maxLength={20} onChange={set('contactPhone')} error={errors.contactPhone} />
        <Input label="Cost per month (PKR, optional)" type="number" min={0} value={form.costPerMonth} onChange={set('costPerMonth')} error={errors.costPerMonth} />
        {type === 'OFFER' && <Input label="Vehicle (optional)" placeholder="White Suzuki Cultus" value={form.vehicle} maxLength={80} onChange={set('vehicle')} />}
        <div className="md:col-span-2">
          <Textarea label="Notes (optional)" rows={2} maxLength={500} placeholder="e.g. female students only, can pick up from main road" value={form.notes} onChange={set('notes')} />
        </div>
        <p className="text-xs text-[var(--text-tertiary)] md:col-span-2">
          Your name and phone number are shown to logged-in students once the post is approved.
        </p>
        <div className="flex justify-end gap-2 md:col-span-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Submit for review
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ------------------------------------------------------------------ review (Transport staff)

export function RideReviewList({ items, loading }: { items: RidePost[]; loading: boolean }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [rejecting, setRejecting] = useState<RidePost | null>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const review = useMutation({
    mutationFn: ({ id, decision, reason }: { id: string; decision: 'APPROVE' | 'REJECT'; reason?: string }) =>
      commuteApi.reviewRide(id, decision, reason),
    onSuccess: (_, v) => {
      dispatch(addToast({ type: 'success', message: v.decision === 'APPROVE' ? 'Published on the board. The student was notified.' : 'Rejected. The student was told why.' }))
      setRejecting(null)
      queryClient.invalidateQueries({ queryKey: ['commute', 'rides'] })
      queryClient.invalidateQueries({ queryKey: ['moderation'] })
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const submitReject = (e: FormEvent) => {
    e.preventDefault()
    const r = reason.trim()
    if (r.length < 3) return setError('Tell the student why (at least 3 characters)')
    if (rejecting) review.mutate({ id: rejecting.id, decision: 'REJECT', reason: r })
  }

  if (loading)
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  if (!items.length) return <EmptyState icon={Check} title="Nothing to review" description="New ride posts appear here after the AI check." />

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        {items.map((r) => {
          const busy = review.isPending && review.variables?.id === r.id
          return (
            <li key={r.id}>
              <Card className="h-full p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={r.type === 'OFFER' ? 'success' : 'info'}>{r.type === 'OFFER' ? `Offers ${r.seats} seat(s)` : `Needs ${r.seats} seat(s)`}</Badge>
                  <Badge variant={r.moderationStatus === 'SPAM' ? 'danger' : 'warning'}>
                    {r.moderationStatus === 'SPAM' ? 'AI: likely spam' : r.moderationStatus === 'AI_APPROVED' ? 'AI: looks fine' : 'Not checked'}
                  </Badge>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-2 font-semibold text-[var(--text-primary)]">
                  {r.fromArea} <ArrowRight className="h-4 w-4" /> {r.toArea}
                </p>
                <p className="text-sm text-[var(--text-secondary)]">
                  Goes {to12h(r.departureTime)}
                  {r.returnTime ? ` · returns ${to12h(r.returnTime)}` : ''} · {r.days}
                </p>
                <p className="text-sm text-[var(--text-secondary)]">
                  {r.postedBy.name} · {r.contactPhone}
                  {r.vehicle ? ` · ${r.vehicle}` : ''}
                  {r.costPerMonth != null ? ` · PKR ${r.costPerMonth.toLocaleString()}/month` : ''}
                </p>
                {r.notes && <p className="mt-1 text-sm text-[var(--text-tertiary)]">“{r.notes}”</p>}
                {r.aiReviewNote && (
                  <p className="mt-2 flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                    <Bot className="h-3.5 w-3.5" /> {r.aiReviewNote}
                  </p>
                )}
                <div className="mt-3 flex justify-end gap-2 border-t border-[var(--border-color)] pt-3">
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy}
                    onClick={() => {
                      setRejecting(r)
                      setReason('')
                      setError('')
                    }}
                  >
                    <X className="mr-1 h-4 w-4" /> Reject
                  </Button>
                  <Button size="sm" variant="success" loading={busy && review.variables?.decision === 'APPROVE'} disabled={busy} onClick={() => review.mutate({ id: r.id, decision: 'APPROVE' })}>
                    <Check className="mr-1 h-4 w-4" /> Publish
                  </Button>
                </div>
              </Card>
            </li>
          )
        })}
      </ul>
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title="Reject ride post" size="sm">
        <form onSubmit={submitReject} className="space-y-3" noValidate>
          <div className="flex flex-wrap gap-1.5">
            {['Phone number looks wrong', 'Route or timing is unclear', 'Duplicate post', 'Not a campus commute'].map((p) => (
              <button key={p} type="button" onClick={() => setReason(p)} className="rounded-full border border-[var(--border-color)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-brand-primary">
                {p}
              </button>
            ))}
          </div>
          <Textarea label="Reason (sent to the student)" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} error={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={review.isPending}>
              Reject
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
