import { FormEvent, useEffect, useMemo, useState } from 'react'
import { PartyPopper } from 'lucide-react'
import { eventsApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { UserRole, VenueType, STATUS_COLORS } from '@/utils/constants'
import type { CampusEvent, EventRegistration } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { EventSlip } from '@/components/events/EventSlip'

type VenueFilter = 'ALL' | 'UNIVERSITY' | 'ISLAMABAD'

function venueLabel(event: CampusEvent): string {
  if (event.venueType === VenueType.CITY || event.venueType === 'CITY') {
    return 'Islamabad'
  }
  return 'University'
}

function feeLabel(event: CampusEvent): string {
  const amount = Number(event.feeAmount ?? 0)
  return `PKR ${Number.isFinite(amount) ? amount.toLocaleString() : '0'}`
}

function isActiveRegistration(reg: EventRegistration) {
  return reg.status !== 'CANCELLED'
}

function canShowTicket(reg: EventRegistration) {
  return reg.status === 'REGISTERED' || reg.status === 'WAITLISTED'
}

export function EventsPage() {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const canCreate = user?.role === UserRole.FACULTY || user?.role === UserRole.ADMIN

  const [items, setItems] = useState<CampusEvent[]>([])
  const [registrations, setRegistrations] = useState<EventRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [slipDownloading, setSlipDownloading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [venueFilter, setVenueFilter] = useState<VenueFilter>('ALL')
  const [ticket, setTicket] = useState<{
    registration: EventRegistration
    event: CampusEvent
  } | null>(null)
  const [paymentModal, setPaymentModal] = useState<{
    registration: EventRegistration
    event: CampusEvent
  } | null>(null)
  const [raastReference, setRaastReference] = useState('')
  const [paying, setPaying] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    startTime: '',
    endTime: '',
    capacity: '50',
    isPaid: false,
    feeAmount: '',
  })

  const registrationByEvent = useMemo(() => {
    const map = new Map<string, EventRegistration>()
    registrations.forEach((r) => {
      if (isActiveRegistration(r)) map.set(r.eventId, r)
    })
    return map
  }, [registrations])

  const filteredItems = useMemo(() => {
    if (venueFilter === 'ALL') return items
    if (venueFilter === 'UNIVERSITY') {
      return items.filter(
        (e) => e.venueType === VenueType.UNIVERSITY || e.venueType === 'UNIVERSITY' || !e.venueType
      )
    }
    return items.filter(
      (e) =>
        e.venueType === VenueType.CITY ||
        e.venueType === 'CITY' ||
        (e.city || '').toLowerCase().includes('islamabad')
    )
  }, [items, venueFilter])

  const load = async () => {
    setLoading(true)
    try {
      const [eventsRes, regs] = await Promise.all([
        eventsApi.getAll({ page: 1, limit: 50 }),
        eventsApi.getMyRegistrations().catch(() => [] as EventRegistration[]),
      ])
      setItems(eventsRes.data ?? [])
      setRegistrations(Array.isArray(regs) ? regs : [])
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || form.title.trim().length < 3) {
      dispatch(addToast({ type: 'error', message: 'Title must be at least 3 characters' }))
      return
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      dispatch(addToast({ type: 'error', message: 'Description must be at least 10 characters' }))
      return
    }
    if (!form.location.trim()) {
      dispatch(addToast({ type: 'error', message: 'Location is required' }))
      return
    }
    if (!form.startTime || !form.endTime) {
      dispatch(addToast({ type: 'error', message: 'Start and end times are required' }))
      return
    }
    if (new Date(form.endTime) <= new Date(form.startTime)) {
      dispatch(addToast({ type: 'error', message: 'End time must be after start time' }))
      return
    }
    const capacity = Number(form.capacity)
    if (!capacity || capacity < 1) {
      dispatch(addToast({ type: 'error', message: 'Capacity must be at least 1' }))
      return
    }
    if (form.isPaid) {
      const fee = Number(form.feeAmount)
      if (!Number.isFinite(fee) || fee <= 0) {
        dispatch(addToast({ type: 'error', message: 'Fee must be greater than 0 when event is paid' }))
        return
      }
    }

    setSubmitting(true)
    try {
      const feeAmount = form.isPaid ? Number(form.feeAmount) : 0
      await eventsApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        capacity,
        isPaid: form.isPaid,
        feeAmount,
        ...(form.isPaid ? { raastMerchantId: 'UNISERVE-RAAST-001' } : {}),
      })
      dispatch(addToast({ type: 'success', message: 'Event created' }))
      setShowForm(false)
      setForm({
        title: '',
        description: '',
        location: '',
        startTime: '',
        endTime: '',
        capacity: '50',
        isPaid: false,
        feeAmount: '',
      })
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (event: CampusEvent) => {
    setActionId(event.id)
    try {
      const registration = await eventsApi.register(event.id)
      await load()

      if (event.isPaid) {
        setPaymentModal({ registration, event })
        setRaastReference('')
        dispatch(
          addToast({
            type: 'success',
            message: 'Registration started — complete Raast payment',
          })
        )
      } else {
        setTicket({ registration, event })
        dispatch(addToast({ type: 'success', message: 'Registered for event' }))
      }
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setActionId(null)
    }
  }

  const handleCancel = async (id: string) => {
    setActionId(id)
    try {
      await eventsApi.cancelRegistration(id)
      dispatch(addToast({ type: 'success', message: 'Registration cancelled' }))
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setActionId(null)
    }
  }

  const openTicket = (event: CampusEvent) => {
    const registration = registrationByEvent.get(event.id)
    if (!registration) return
    setTicket({ registration, event })
  }

  const openPayment = (event: CampusEvent) => {
    const registration = registrationByEvent.get(event.id)
    if (!registration) return
    setPaymentModal({ registration, event })
    setRaastReference(registration.raastReference ?? '')
  }

  const handlePaySubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!paymentModal) return
    const ref = raastReference.trim()
    if (ref.length < 6) {
      dispatch(
        addToast({
          type: 'error',
          message: 'Raast reference must be at least 6 characters',
        })
      )
      return
    }

    setPaying(true)
    try {
      const registration = await eventsApi.pay(paymentModal.event.id, {
        raastReference: ref,
      })
      setPaymentModal(null)
      setRaastReference('')
      dispatch(
        addToast({
          type: 'success',
          message: 'Waiting for admin approval',
        })
      )
      await load()
      if (registration.status === 'AWAITING_APPROVAL') {
        // keep messaging clear in UI via list badges
      }
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setPaying(false)
    }
  }

  const handleSimulatePay = async () => {
    if (!paymentModal) return
    setPaying(true)
    try {
      await eventsApi.simulatePayment(paymentModal.registration.id)
      setPaymentModal(null)
      setRaastReference('')
      dispatch(
        addToast({
          type: 'success',
          message: 'Waiting for admin approval',
        })
      )
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setPaying(false)
    }
  }

  const handleDownloadSlip = async (registration: EventRegistration) => {
    setSlipDownloading(true)
    try {
      await eventsApi.downloadSlip(registration.id)
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setSlipDownloading(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Events</h1>
          <p className="text-[var(--text-secondary)]">Discover and register for campus events</p>
        </div>
        {canCreate && (
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'Create event'}
          </Button>
        )}
      </header>

      <section aria-label="Venue filters" className="flex flex-wrap gap-2">
        {(
          [
            ['ALL', 'All'],
            ['UNIVERSITY', 'University'],
            ['ISLAMABAD', 'Islamabad'],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            size="sm"
            variant={venueFilter === value ? 'primary' : 'secondary'}
            onClick={() => setVenueFilter(value)}
          >
            {label}
          </Button>
        ))}
      </section>

      {showForm && canCreate && (
        <section aria-label="Create event">
          <Card>
            <CardHeader>
              <CardTitle>Create event</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4" noValidate>
                <Input
                  id="event-title"
                  label="Title"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
                <Input
                  id="event-location"
                  label="Location"
                  required
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                />
                <Input
                  id="event-start"
                  label="Start"
                  type="datetime-local"
                  required
                  value={form.startTime}
                  onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                />
                <Input
                  id="event-end"
                  label="End"
                  type="datetime-local"
                  required
                  value={form.endTime}
                  onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                />
                <Input
                  id="event-capacity"
                  label="Capacity"
                  type="number"
                  min={1}
                  required
                  value={form.capacity}
                  onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
                />
                <div className="flex flex-col gap-3 justify-end">
                  <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-[var(--border-color)]"
                      checked={form.isPaid}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          isPaid: e.target.checked,
                          feeAmount: e.target.checked ? f.feeAmount : '',
                        }))
                      }
                    />
                    Is Paid
                  </label>
                  {form.isPaid && (
                    <Input
                      id="event-fee"
                      label="Fee amount (PKR)"
                      type="number"
                      min={1}
                      step="1"
                      required
                      value={form.feeAmount}
                      onChange={(e) => setForm((f) => ({ ...f, feeAmount: e.target.value }))}
                    />
                  )}
                </div>
                <div className="md:col-span-2">
                  <Textarea
                    id="event-description"
                    label="Description"
                    required
                    minLength={10}
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <Button type="submit" loading={submitting}>
                    Create
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </section>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={PartyPopper}
          title="No events yet"
          description="Campus events will show up here."
        />
      ) : (
        <section className="space-y-3" aria-label="Events list">
          {filteredItems.map((item) => {
            const registration = registrationByEvent.get(item.id)
            const isRegistered = !!registration
            return (
              <article key={item.id}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-[var(--text-primary)]">{item.title}</h2>
                        <Badge variant="info">{item.status}</Badge>
                        <Badge variant="primary">{venueLabel(item)}</Badge>
                        <Badge variant={item.isPaid ? 'warning' : 'success'}>
                          {item.isPaid ? `Paid · ${feeLabel(item)}` : 'Free'}
                        </Badge>
                        {item.city && <Badge>{item.city}</Badge>}
                        {registration && (
                          <Badge className={STATUS_COLORS[registration.status] || ''}>
                            {registration.status.replace(/_/g, ' ')}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] mt-1">{item.description}</p>
                      <p className="text-xs text-[var(--text-tertiary)] mt-2">
                        {item.location} · {new Date(item.startTime).toLocaleString()} →{' '}
                        {new Date(item.endTime).toLocaleString()}
                        {typeof item.registrationCount === 'number'
                          ? ` · ${item.registrationCount}/${item.capacity} registered`
                          : ` · Cap ${item.capacity}`}
                      </p>
                      {registration?.status === 'AWAITING_APPROVAL' && (
                        <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">
                          Waiting for admin approval
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isRegistered ? (
                        <>
                          {registration.status === 'PAYMENT_PENDING' && (
                            <Button size="sm" onClick={() => openPayment(item)}>
                              Complete payment
                            </Button>
                          )}
                          {canShowTicket(registration) && (
                            <>
                              <Button size="sm" variant="secondary" onClick={() => openTicket(item)}>
                                View Ticket
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                loading={slipDownloading && actionId === item.id}
                                onClick={() => {
                                  setActionId(item.id)
                                  handleDownloadSlip(registration).finally(() =>
                                    setActionId(null)
                                  )
                                }}
                              >
                                Download Slip
                              </Button>
                            </>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={actionId === item.id}
                            onClick={() => handleCancel(item.id)}
                          >
                            Cancel registration
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          loading={actionId === item.id}
                          onClick={() => handleRegister(item)}
                          disabled={item.status === 'CANCELLED' || item.status === 'COMPLETED'}
                        >
                          Register
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </article>
            )
          })}
        </section>
      )}

      <Modal
        open={!!ticket}
        onClose={() => setTicket(null)}
        title="Event ticket"
        description="Show this slip at the venue entrance"
        size="md"
      >
        {ticket && (
          <EventSlip
            event={ticket.event}
            registration={ticket.registration}
            user={user}
            downloading={slipDownloading}
            onDownload={() => handleDownloadSlip(ticket.registration)}
          />
        )}
      </Modal>

      <Modal
        open={!!paymentModal}
        onClose={() => {
          if (!paying) {
            setPaymentModal(null)
            setRaastReference('')
          }
        }}
        title="Raast payment"
        description="Pay via Raast / JazzCash / bank app, then submit your transaction reference"
        size="md"
      >
        {paymentModal && (
          <form onSubmit={handlePaySubmit} className="space-y-4" noValidate>
            <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 space-y-2 text-sm">
              <p className="font-medium text-[var(--text-primary)]">{paymentModal.event.title}</p>
              <p className="text-[var(--text-secondary)]">
                Amount:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {feeLabel(paymentModal.event)}
                </span>
              </p>
              <p className="text-[var(--text-secondary)]">
                Merchant ID:{' '}
                <span className="font-mono text-[var(--text-primary)]">
                  {paymentModal.event.raastMerchantId || 'UNISERVE-RAAST-001'}
                </span>
              </p>
              <p className="text-xs text-[var(--text-tertiary)]">
                Pay via Raast / JazzCash / bank app using the merchant ID above, then enter the
                transaction reference from your receipt.
              </p>
            </div>

            <Input
              id="raast-reference"
              label="Raast transaction reference"
              required
              minLength={6}
              placeholder="e.g. RAAST-1712345678"
              value={raastReference}
              onChange={(e) => setRaastReference(e.target.value)}
            />

            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={paying}>
                Submit payment
              </Button>
              <Button
                type="button"
                variant="secondary"
                loading={paying}
                onClick={handleSimulatePay}
              >
                Simulate Raast Payment
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
