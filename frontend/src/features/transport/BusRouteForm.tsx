import { FormEvent, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { commuteApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { BusRoute, BusRouteInput, BusStop } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
const PHONE = /^\+?[0-9][0-9\s-]{6,18}$/
const DAYS = ['Mon-Fri', 'Mon-Sat', 'Daily', 'Weekends']
const CAMPUS = 'Air University (E-9)'

/** Create or edit a university bus route. Admins and Transport officers only. */
export function BusRouteForm({ route, onClose }: { route: BusRoute | null; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    routeNumber: route?.routeNumber ?? '',
    name: route?.name ?? '',
    returnDeparture: route?.returnDeparture ?? '16:15',
    operatingDays: route?.operatingDays ?? 'Mon-Fri',
    vehicleNumber: route?.vehicleNumber ?? '',
    seats: String(route?.seats ?? 45),
    farePerMonth: String(route?.farePerMonth ?? 6500),
    contactPhone: route?.contactPhone ?? '',
    notes: route?.notes ?? '',
  })
  const [stops, setStops] = useState<BusStop[]>(
    route?.stops?.length ? route.stops : [{ stop: '', time: '07:00' }, { stop: CAMPUS, time: '07:45' }]
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const save = useMutation({
    mutationFn: () => {
      const body: BusRouteInput = {
        routeNumber: form.routeNumber.trim(),
        name: form.name.trim(),
        stops: stops.map((s) => ({ stop: s.stop.trim(), time: s.time })),
        returnDeparture: form.returnDeparture,
        operatingDays: form.operatingDays,
        seats: Number(form.seats),
        farePerMonth: Number(form.farePerMonth),
        // null clears an optional field on edit
        vehicleNumber: (form.vehicleNumber.trim() || (route ? null : undefined)) as string | undefined,
        contactPhone: (form.contactPhone.trim() || (route ? null : undefined)) as string | undefined,
        notes: (form.notes.trim() || (route ? null : undefined)) as string | undefined,
      }
      return route ? commuteApi.updateRoute(route.id, body) : commuteApi.createRoute(body)
    },
    onSuccess: () => {
      dispatch(addToast({ type: 'success', message: route ? 'Route updated' : 'Route added. Students can see it now.' }))
      queryClient.invalidateQueries({ queryKey: ['commute', 'bus-routes'] })
      onClose()
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const setStop = (i: number, patch: Partial<BusStop>) => setStops((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const move = (i: number, d: -1 | 1) =>
    setStops((s) => {
      const n = [...s]
      ;[n[i], n[i + d]] = [n[i + d], n[i]]
      return n
    })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!/^[A-Za-z0-9-]{1,10}$/.test(form.routeNumber.trim())) errs.routeNumber = 'e.g. 5 or 2A'
    if (form.name.trim().length < 3) errs.name = 'e.g. Bahria Town / DHA'
    if (stops.length < 2) errs.stops = 'A route needs at least 2 stops'
    stops.forEach((s, i) => {
      if (s.stop.trim().length < 2) errs.stops = `Stop ${i + 1} needs a name`
      else if (!HHMM.test(s.time)) errs.stops = `Stop ${i + 1} needs a time`
      else if (i > 0 && s.time < stops[i - 1].time) errs.stops = `Stop ${i + 1} is earlier than the stop before it`
    })
    if (!HHMM.test(form.returnDeparture)) errs.returnDeparture = 'Pick a time'
    const seats = Number(form.seats)
    if (!Number.isInteger(seats) || seats < 1 || seats > 100) errs.seats = '1 to 100'
    const fare = Number(form.farePerMonth)
    if (!Number.isInteger(fare) || fare < 0 || fare > 100000) errs.farePerMonth = '0 to 100,000'
    if (form.vehicleNumber.trim() && !/^[A-Za-z0-9 -]{2,20}$/.test(form.vehicleNumber.trim())) errs.vehicleNumber = 'e.g. RIM-1105'
    if (form.contactPhone.trim() && !PHONE.test(form.contactPhone.trim())) errs.contactPhone = 'e.g. 051-1234570'
    setErrors(errs)
    if (!Object.keys(errs).length) save.mutate()
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <Modal open onClose={onClose} title={route ? `Edit route ${route.routeNumber}` : 'Add bus route'} size="lg">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
          <Input label="Route no." value={form.routeNumber} maxLength={10} onChange={set('routeNumber')} error={errors.routeNumber} />
          <Input label="Route name" placeholder="Bahria Town / DHA" value={form.name} maxLength={120} onChange={set('name')} error={errors.name} />
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium text-[var(--text-primary)]">Morning stops, in order</legend>
          {stops.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-6 text-right text-xs text-[var(--text-tertiary)]">{i + 1}</span>
              <input
                aria-label={`Stop ${i + 1} name`}
                value={s.stop}
                maxLength={80}
                placeholder="Stop name"
                onChange={(e) => setStop(i, { stop: e.target.value })}
                className="min-w-0 flex-1 rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                aria-label={`Stop ${i + 1} time`}
                type="time"
                value={s.time}
                onChange={(e) => setStop(i, { time: e.target.value })}
                className="w-32 rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-2 text-sm text-[var(--text-primary)]"
              />
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 text-[var(--text-tertiary)] disabled:opacity-30">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Move down" disabled={i === stops.length - 1} onClick={() => move(i, 1)} className="p-1 text-[var(--text-tertiary)] disabled:opacity-30">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Remove stop"
                disabled={stops.length <= 2}
                onClick={() => setStops((x) => x.filter((_, j) => j !== i))}
                className="p-1 text-[var(--text-tertiary)] hover:text-red-500 disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {errors.stops && <p className="text-sm text-red-500">{errors.stops}</p>}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={stops.length >= 25}
            onClick={() => setStops((x) => [...x.slice(0, -1), { stop: '', time: x[x.length - 2]?.time ?? '07:00' }, x[x.length - 1]])}
          >
            <Plus className="mr-1 h-4 w-4" /> Add stop before campus
          </Button>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Leaves campus at" type="time" value={form.returnDeparture} onChange={set('returnDeparture')} error={errors.returnDeparture} />
          <Select label="Days" value={form.operatingDays} onChange={set('operatingDays')} options={DAYS.map((d) => ({ value: d, label: d }))} />
          <Input label="Seats" type="number" min={1} max={100} value={form.seats} onChange={set('seats')} error={errors.seats} />
          <Input label="Monthly fare (PKR)" type="number" min={0} value={form.farePerMonth} onChange={set('farePerMonth')} error={errors.farePerMonth} />
          <Input label="Vehicle no. (optional)" value={form.vehicleNumber} maxLength={20} onChange={set('vehicleNumber')} error={errors.vehicleNumber} />
          <Input label="Contact phone (optional)" type="tel" value={form.contactPhone} maxLength={20} onChange={set('contactPhone')} error={errors.contactPhone} />
        </div>
        <Textarea label="Notes for students (optional)" rows={2} maxLength={300} value={form.notes} onChange={set('notes')} />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            {route ? 'Save changes' : 'Add route'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
