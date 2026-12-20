import { FormEvent, useMemo, useState } from 'react'
import { useNow } from '@/hooks/useNow'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowRight, Bus, Car, Clock, Phone, Plus, Users } from 'lucide-react'
import { getErrorMessage, transportApi } from '@/api'
import type { ApproveTransportData } from '@/api/campus.api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { formatDateTime, formatEnumValue } from '@/utils/format'
import type { TransportRequest, TransportStatus, VehicleType } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { DateTimePicker } from '@/components/ui/DateTimePicker'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'

// Mirrors backend VEHICLE_CAPACITY and the notice/advance rules in TransportService.
const VEHICLES: Record<VehicleType, { label: string; capacity: number }> = {
  CAR: { label: 'Car', capacity: 4 },
  VAN: { label: 'Van', capacity: 12 },
  COASTER: { label: 'Coaster', capacity: 25 },
  BUS: { label: 'Bus', capacity: 60 },
}
const MIN_NOTICE_HOURS = 24
const MAX_ADVANCE_DAYS = 90
const MAX_TRIP_HOURS = 72
const PHONE_REGEX = /^\+?[0-9][0-9\s-]{6,18}$/

const statusVariant: Record<TransportStatus, 'warning' | 'success' | 'danger' | 'default' | 'info'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'default',
  COMPLETED: 'info',
}

/** "yyyy-MM-ddTHH:mm" in local time for the date-time picker. */
const localInput = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const parseLocal = (v: string) => (v ? new Date(v) : null)

/** Official university-vehicle requests (one tab of the Transport hub). */
export function VehicleRequestsPanel() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<TransportStatus | ''>('')
  const [when, setWhen] = useState<'upcoming' | 'past' | ''>('upcoming')
  const [showCreate, setShowCreate] = useState(false)
  const [approving, setApproving] = useState<TransportRequest | null>(null)
  const [rejecting, setRejecting] = useState<TransportRequest | null>(null)

  const query = useQuery({
    queryKey: ['transport', status, when],
    queryFn: () => transportApi.getAll({ status, when, limit: 50 }),
  })
  const isManager = query.data?.meta.isManager ?? false
  const items = query.data?.data ?? []

  const refresh = (msg: string) => {
    dispatch(addToast({ type: 'success', message: msg }))
    queryClient.invalidateQueries({ queryKey: ['transport'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }
  const onError = (err: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) }))

  const cancel = useMutation({ mutationFn: (id: string) => transportApi.cancel(id), onSuccess: () => refresh('Trip cancelled'), onError })
  const complete = useMutation({ mutationFn: (id: string) => transportApi.complete(id), onSuccess: () => refresh('Trip marked completed'), onError })

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">{isManager ? 'Vehicle requests' : 'Request a university vehicle'}</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {isManager
              ? 'Approve trips, allocate a vehicle and driver, and close completed trips.'
              : `For official trips (field visits, competitions). Book at least ${MIN_NOTICE_HOURS} hours ahead.`}
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" /> Request vehicle
        </Button>
      </header>

      <Card className="p-4">
        <CardContent className="flex flex-wrap gap-3">
          <Select
            aria-label="When"
            className="w-44"
            value={when}
            onChange={(e) => setWhen(e.target.value as typeof when)}
            options={[
              { value: 'upcoming', label: 'Upcoming trips' },
              { value: 'past', label: 'Past trips' },
              { value: '', label: 'All trips' },
            ]}
          />
          <Select
            aria-label="Status"
            className="w-44"
            value={status}
            onChange={(e) => setStatus(e.target.value as TransportStatus | '')}
            options={[{ value: '', label: 'All statuses' }, ...Object.keys(statusVariant).map((s) => ({ value: s, label: formatEnumValue(s) }))]}
          />
        </CardContent>
      </Card>

      {query.isLoading ? (
        <SkeletonCard />
      ) : query.isError ? (
        <EmptyState icon={AlertTriangle} title="Could not load requests" description={getErrorMessage(query.error)} action={{ label: 'Retry', onClick: () => query.refetch() }} />
      ) : items.length === 0 ? (
        <EmptyState icon={Bus} title="No trips here" description="Need a vehicle for a field visit or competition? Send a request." action={{ label: 'Request vehicle', onClick: () => setShowCreate(true) }} />
      ) : (
        <div className="space-y-3">
          {items.map((r) => {
            const departed = new Date(r.departureTime) < new Date()
            return (
              <Card key={r.id} className="p-4">
                <CardContent>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--text-primary)]">
                        {r.pickupLocation} <ArrowRight className="w-4 h-4 text-[var(--text-tertiary)]" /> {r.destination}
                      </div>
                      <p className="text-sm text-[var(--text-secondary)]">{r.purpose}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-tertiary)]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {formatDateTime(r.departureTime)}
                          {r.returnTime && <> – {formatDateTime(r.returnTime)}</>}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Car className="w-3 h-3" /> {VEHICLES[r.vehicleType].label}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" /> {r.passengers} passengers
                        </span>
                        {isManager && r.requester && (
                          <span>
                            Requested by {r.requester.name} ({formatEnumValue(r.requester.role)})
                          </span>
                        )}
                      </div>
                      {r.status === 'APPROVED' && r.vehicleNumber && (
                        <div className="rounded-lg bg-green-50 p-2 text-sm text-green-800 dark:bg-green-900/20 dark:text-green-300">
                          Vehicle <strong>{r.vehicleNumber}</strong> · Driver {r.driverName}{' '}
                          <a href={`tel:${r.driverPhone}`} className="inline-flex items-center gap-1 underline">
                            <Phone className="w-3 h-3" /> {r.driverPhone}
                          </a>
                        </div>
                      )}
                      {r.officerNotes && <p className="text-sm italic text-[var(--text-secondary)]">Transport office: {r.officerNotes}</p>}
                    </div>
                    <div className="flex flex-row-reverse items-center justify-between gap-2 sm:flex-col sm:items-end">
                      <Badge variant={statusVariant[r.status]}>{formatEnumValue(r.status)}</Badge>
                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        {isManager && r.status === 'PENDING' && !departed && (
                          <>
                            <Button size="sm" variant="success" onClick={() => setApproving(r)}>
                              Approve
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => setRejecting(r)}>
                              Reject
                            </Button>
                          </>
                        )}
                        {isManager && r.status === 'APPROVED' && departed && (
                          <Button size="sm" variant="secondary" loading={complete.isPending && complete.variables === r.id} onClick={() => complete.mutate(r.id)}>
                            Mark completed
                          </Button>
                        )}
                        {(r.status === 'PENDING' || r.status === 'APPROVED') && !departed && (
                          <Button size="sm" variant="ghost" loading={cancel.isPending && cancel.variables === r.id} onClick={() => cancel.mutate(r.id)}>
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <CreateTripModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={() => refresh('Request sent to the Transport department')} />
      {approving && <ApproveModal request={approving} onClose={() => setApproving(null)} onDone={() => refresh('Trip approved and requester notified')} />}
      {rejecting && <RejectModal request={rejecting} onClose={() => setRejecting(null)} onDone={() => refresh('Request rejected')} />}
    </div>
  )
}

function CreateTripModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const dispatch = useAppDispatch()
  const now = useNow()
  const minDeparture = useMemo(() => localInput(new Date(now + MIN_NOTICE_HOURS * 3_600_000 + 5 * 60_000)), [now])
  const [form, setForm] = useState({
    vehicleType: 'VAN' as VehicleType,
    pickupLocation: 'Main Gate, Air University',
    destination: '',
    departureTime: '',
    returnTime: '',
    passengers: '1',
    purpose: '',
  })
  const [touched, setTouched] = useState(false)

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    const dep = parseLocal(form.departureTime)
    const ret = parseLocal(form.returnTime)
    const pax = Number(form.passengers)
    if (form.pickupLocation.trim().length < 3) e.pickupLocation = 'Enter a pickup location'
    if (form.destination.trim().length < 3) e.destination = 'Enter a destination'
    else if (form.destination.trim().toLowerCase() === form.pickupLocation.trim().toLowerCase()) e.destination = 'Destination must differ from pickup'
    if (!dep) e.departureTime = 'Choose a departure time'
    else if (dep.getTime() < now + MIN_NOTICE_HOURS * 3_600_000) e.departureTime = `At least ${MIN_NOTICE_HOURS} hours notice is required`
    else if (dep.getTime() > now + MAX_ADVANCE_DAYS * 86_400_000) e.departureTime = `At most ${MAX_ADVANCE_DAYS} days ahead`
    if (ret && dep) {
      if (ret <= dep) e.returnTime = 'Return must be after departure'
      else if (ret.getTime() - dep.getTime() > MAX_TRIP_HOURS * 3_600_000) e.returnTime = `A trip can be at most ${MAX_TRIP_HOURS} hours`
    }
    if (!Number.isInteger(pax) || pax < 1) e.passengers = 'At least 1 passenger'
    else if (pax > VEHICLES[form.vehicleType].capacity) e.passengers = `A ${VEHICLES[form.vehicleType].label.toLowerCase()} seats at most ${VEHICLES[form.vehicleType].capacity}`
    if (form.purpose.trim().length < 10) e.purpose = 'Describe the purpose (at least 10 characters)'
    return e
  }, [form, now])

  const mutation = useMutation({
    mutationFn: () =>
      transportApi.create({
        vehicleType: form.vehicleType,
        pickupLocation: form.pickupLocation.trim(),
        destination: form.destination.trim(),
        departureTime: new Date(form.departureTime).toISOString(),
        returnTime: form.returnTime ? new Date(form.returnTime).toISOString() : undefined,
        passengers: Number(form.passengers),
        purpose: form.purpose.trim(),
      }),
    onSuccess: () => {
      onCreated()
      setTouched(false)
      setForm((f) => ({ ...f, destination: '', departureTime: '', returnTime: '', passengers: '1', purpose: '' }))
      onClose()
    },
    onError: (err) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!Object.keys(errors).length) mutation.mutate()
  }
  const err = (k: string) => (touched ? errors[k] : undefined)

  return (
    <Modal open={open} onClose={onClose} title="Request a vehicle" size="md">
      <form className="space-y-4" onSubmit={submit} noValidate>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Vehicle">
          {(Object.keys(VEHICLES) as VehicleType[]).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={form.vehicleType === v}
              onClick={() => setForm({ ...form, vehicleType: v })}
              className={
                'rounded-lg border-2 p-2 text-center text-sm transition ' +
                (form.vehicleType === v ? 'border-brand-primary bg-brand-primary/10 text-brand-primary' : 'border-[var(--border-color)] text-[var(--text-secondary)]')
              }
            >
              <span className="block font-semibold">{VEHICLES[v].label}</span>
              <span className="text-xs">up to {VEHICLES[v].capacity}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Pickup" maxLength={200} value={form.pickupLocation} onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })} error={err('pickupLocation')} />
          <Input label="Destination" maxLength={200} value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} error={err('destination')} placeholder="NUST H-12" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <DateTimePicker label="Departure" value={form.departureTime} min={minDeparture} onChange={(v) => setForm({ ...form, departureTime: v })} error={err('departureTime')} required />
          <DateTimePicker label="Return (optional)" value={form.returnTime} min={form.departureTime || minDeparture} onChange={(v) => setForm({ ...form, returnTime: v })} error={err('returnTime')} />
        </div>
        <Input
          type="number"
          label="Passengers"
          min={1}
          max={VEHICLES[form.vehicleType].capacity}
          value={form.passengers}
          onChange={(e) => setForm({ ...form, passengers: e.target.value })}
          error={err('passengers')}
        />
        <Textarea label="Purpose" rows={3} maxLength={1000} value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} error={err('purpose')} placeholder="Team travel for the inter-university programming contest" />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Send request
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function ApproveModal({ request, onClose, onDone }: { request: TransportRequest; onClose: () => void; onDone: () => void }) {
  const dispatch = useAppDispatch()
  const [form, setForm] = useState<ApproveTransportData>({ vehicleNumber: '', driverName: '', driverPhone: '', notes: '' })
  const [touched, setTouched] = useState(false)
  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    if (!/^[A-Za-z0-9 -]{3,30}$/.test(form.vehicleNumber.trim())) e.vehicleNumber = 'e.g. LEA-1234'
    if (form.driverName.trim().length < 2) e.driverName = 'Driver name is required'
    if (!PHONE_REGEX.test(form.driverPhone.trim())) e.driverPhone = 'e.g. 0300-1234567'
    return e
  }, [form])
  const mutation = useMutation({
    mutationFn: () =>
      transportApi.approve(request.id, {
        vehicleNumber: form.vehicleNumber.trim(),
        driverName: form.driverName.trim(),
        driverPhone: form.driverPhone.trim(),
        notes: form.notes?.trim() || undefined,
      }),
    onSuccess: () => {
      onDone()
      onClose()
    },
    onError: (err) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) })),
  })
  return (
    <Modal open onClose={onClose} title="Approve trip" description={`${request.pickupLocation} → ${request.destination}, ${formatDateTime(request.departureTime)}`} size="sm">
      <form
        className="space-y-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (!Object.keys(errors).length) mutation.mutate()
        }}
      >
        <Input label="Vehicle number" value={form.vehicleNumber} maxLength={30} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} error={touched ? errors.vehicleNumber : undefined} />
        <Input label="Driver name" value={form.driverName} maxLength={100} onChange={(e) => setForm({ ...form, driverName: e.target.value })} error={touched ? errors.driverName : undefined} />
        <Input label="Driver phone" type="tel" value={form.driverPhone} maxLength={20} onChange={(e) => setForm({ ...form, driverPhone: e.target.value })} error={touched ? errors.driverPhone : undefined} />
        <Textarea label="Note for requester (optional)" rows={2} maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="success" loading={mutation.isPending}>
            Approve
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function RejectModal({ request, onClose, onDone }: { request: TransportRequest; onClose: () => void; onDone: () => void }) {
  const dispatch = useAppDispatch()
  const [reason, setReason] = useState('')
  const mutation = useMutation({
    mutationFn: () => transportApi.reject(request.id, reason.trim()),
    onSuccess: () => {
      onDone()
      onClose()
    },
    onError: (err) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) })),
  })
  return (
    <Modal open onClose={onClose} title="Reject request" size="sm">
      <div className="space-y-3">
        <Textarea label="Reason" rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} helperText="The requester will see this." />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" disabled={reason.trim().length < 5} loading={mutation.isPending} onClick={() => mutation.mutate()}>
            Reject
          </Button>
        </div>
      </div>
    </Modal>
  )
}
