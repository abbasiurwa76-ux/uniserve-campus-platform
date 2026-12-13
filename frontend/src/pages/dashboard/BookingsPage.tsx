import { FormEvent, useEffect, useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { Calendar, List } from 'lucide-react'
import { bookingsApi, facilitiesApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { STATUS_COLORS } from '@/utils/constants'
import type { Booking, Facility } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { DateTimePicker } from '@/components/ui/DateTimePicker'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { cn } from '@/lib/cn'

type ViewMode = 'list' | 'calendar'

function facilityOptionLabel(f: Facility): string {
  const place = f.location || f.building || f.roomNumber
  return place ? `${f.name} (${place})` : f.name
}

function statusDotClass(status: string): string {
  if (status === 'APPROVED') return 'bg-green-500'
  if (status === 'PENDING') return 'bg-amber-500'
  if (status === 'REJECTED') return 'bg-red-500'
  return 'bg-gray-400'
}

export function BookingsPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<Booking[]>([])
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [view, setView] = useState<ViewMode>('list')
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()))
  const [selectedDay, setSelectedDay] = useState(() => new Date())
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null)
  const [form, setForm] = useState({
    facilityId: '',
    startTime: '',
    endTime: '',
    purpose: '',
  })

  const load = async () => {
    setLoading(true)
    try {
      const [bookingsRes, facilitiesList] = await Promise.all([
        bookingsApi.getAll({ page: 1, limit: 100 }),
        facilitiesApi.getAll(true).catch(() => [] as Facility[]),
      ])
      setItems(bookingsRes.data ?? [])
      setFacilities(facilitiesList)
      if (facilitiesList.length && !form.facilityId) {
        setForm((f) => ({ ...f, facilityId: facilitiesList[0].id }))
      }
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor))
    const end = endOfWeek(endOfMonth(monthCursor))
    return eachDayOfInterval({ start, end })
  }, [monthCursor])

  const bookingsByDay = useMemo(() => {
    const map = new Map<string, Booking[]>()
    items.forEach((booking) => {
      const key = format(new Date(booking.startTime), 'yyyy-MM-dd')
      const list = map.get(key) ?? []
      list.push(booking)
      map.set(key, list)
    })
    return map
  }, [items])

  const selectedDayKey = format(selectedDay, 'yyyy-MM-dd')
  const selectedDayBookings = useMemo(() => {
    const list = bookingsByDay.get(selectedDayKey) ?? []
    return [...list].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    )
  }, [bookingsByDay, selectedDayKey])

  const goToday = () => {
    const today = new Date()
    setMonthCursor(startOfMonth(today))
    setSelectedDay(today)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.facilityId) {
      dispatch(addToast({ type: 'error', message: 'Select a facility' }))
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
    if (!form.purpose.trim() || form.purpose.trim().length < 5) {
      dispatch(addToast({ type: 'error', message: 'Purpose must be at least 5 characters' }))
      return
    }

    setSubmitting(true)
    try {
      await bookingsApi.create({
        facilityId: form.facilityId,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        purpose: form.purpose.trim(),
      })
      dispatch(addToast({ type: 'success', message: 'Booking requested' }))
      setForm((f) => ({ ...f, startTime: '', endTime: '', purpose: '' }))
      setShowForm(false)
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setSubmitting(false)
    }
  }

  const facilityOptions =
    facilities.length > 0
      ? facilities.map((f) => ({ value: f.id, label: facilityOptionLabel(f) }))
      : [{ value: '', label: 'No facilities loaded — enter UUID below' }]

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Bookings</h1>
          <p className="text-[var(--text-secondary)]">Reserve campus facilities</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={view === 'list' ? 'primary' : 'secondary'}
            onClick={() => setView('list')}
          >
            <List className="w-4 h-4 mr-1" />
            List
          </Button>
          <Button
            size="sm"
            variant={view === 'calendar' ? 'primary' : 'secondary'}
            onClick={() => setView('calendar')}
          >
            <Calendar className="w-4 h-4 mr-1" />
            Calendar
          </Button>
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'New booking'}
          </Button>
        </div>
      </header>

      {showForm && (
        <section aria-label="Request booking">
          <Card>
            <CardHeader>
              <CardTitle>Request booking</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {facilities.length > 0 ? (
                  <Select
                    id="booking-facility"
                    label="Facility"
                    options={facilityOptions}
                    value={form.facilityId}
                    onChange={(e) => setForm((f) => ({ ...f, facilityId: e.target.value }))}
                  />
                ) : (
                  <Input
                    id="booking-facility-id"
                    label="Facility ID"
                    required
                    placeholder="UUID of facility"
                    value={form.facilityId}
                    onChange={(e) => setForm((f) => ({ ...f, facilityId: e.target.value }))}
                  />
                )}
                <DateTimePicker
                  id="booking-start"
                  label="Start"
                  required
                  value={form.startTime}
                  onChange={(startTime) => setForm((f) => ({ ...f, startTime }))}
                />
                <DateTimePicker
                  id="booking-end"
                  label="End"
                  required
                  value={form.endTime}
                  min={form.startTime || undefined}
                  onChange={(endTime) => setForm((f) => ({ ...f, endTime }))}
                />
                <Textarea
                  id="booking-purpose"
                  label="Purpose"
                  required
                  minLength={5}
                  rows={3}
                  value={form.purpose}
                  onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))}
                />
                <Button type="submit" loading={submitting}>
                  Submit request
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : view === 'calendar' ? (
        <section
          aria-label="Bookings calendar"
          className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label="Previous month"
                  onClick={() => setMonthCursor((m) => addMonths(m, -1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label="Next month"
                  onClick={() => setMonthCursor((m) => addMonths(m, 1))}
                >
                  Next
                </Button>
                <Button size="sm" variant="secondary" onClick={goToday}>
                  Today
                </Button>
              </div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                {format(monthCursor, 'MMMM yyyy')}
              </h2>
            </div>

            <Card className="overflow-x-auto p-2">
              <table
                className="w-full min-w-[640px] border-collapse table-fixed"
                role="grid"
                aria-label={`${format(monthCursor, 'MMMM yyyy')} calendar`}
              >
                <thead>
                  <tr role="row">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                      <th
                        key={day}
                        scope="col"
                        role="columnheader"
                        className="p-2 text-xs font-medium text-[var(--text-tertiary)]"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: calendarDays.length / 7 }).map((_, weekIdx) => (
                    <tr key={weekIdx} role="row">
                      {calendarDays.slice(weekIdx * 7, weekIdx * 7 + 7).map((day) => {
                        const key = format(day, 'yyyy-MM-dd')
                        const dayBookings = bookingsByDay.get(key) ?? []
                        const isToday = isSameDay(day, new Date())
                        const isSelected = isSameDay(day, selectedDay)
                        const inMonth = isSameMonth(day, monthCursor)

                        return (
                          <td
                            key={key}
                            role="gridcell"
                            aria-selected={isSelected}
                            className={cn(
                              'align-top border border-[var(--border-color)] p-1 h-24',
                              !inMonth && 'bg-[var(--bg-tertiary)]/40'
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedDay(day)}
                              className={cn(
                                'w-full h-full text-left rounded-md p-1.5 transition-colors',
                                'hover:bg-[var(--bg-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary',
                                isSelected && 'bg-brand-primary/10',
                                isToday && 'ring-2 ring-brand-primary ring-inset'
                              )}
                              aria-label={`${format(day, 'MMMM d, yyyy')}${
                                dayBookings.length
                                  ? `, ${dayBookings.length} booking${dayBookings.length === 1 ? '' : 's'}`
                                  : ''
                              }`}
                            >
                              <span
                                className={cn(
                                  'inline-flex items-center justify-center w-7 h-7 text-xs font-medium rounded-full',
                                  isToday
                                    ? 'bg-brand-primary text-white'
                                    : 'text-[var(--text-secondary)]'
                                )}
                              >
                                {format(day, 'd')}
                              </span>
                              {dayBookings.length > 0 && (
                                <span
                                  className="mt-2 flex flex-wrap gap-1"
                                  aria-hidden="true"
                                >
                                  {dayBookings.slice(0, 4).map((b) => (
                                    <span
                                      key={b.id}
                                      className={cn(
                                        'w-1.5 h-1.5 rounded-full',
                                        statusDotClass(b.status)
                                      )}
                                    />
                                  ))}
                                </span>
                              )}
                            </button>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          <aside
            className="lg:sticky lg:top-6 h-fit"
            aria-label={`Bookings for ${format(selectedDay, 'MMMM d, yyyy')}`}
          >
            <Card className="p-4 space-y-3">
              <div>
                <h3 className="font-semibold text-[var(--text-primary)]">
                  {format(selectedDay, 'EEEE, MMM d')}
                </h3>
                <p className="text-xs text-[var(--text-tertiary)]">
                  {selectedDayBookings.length} booking
                  {selectedDayBookings.length === 1 ? '' : 's'}
                </p>
              </div>

              {selectedDayBookings.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">No bookings this day.</p>
              ) : (
                <ul className="space-y-2">
                  {selectedDayBookings.map((booking) => (
                    <li key={booking.id}>
                      <button
                        type="button"
                        onClick={() => setDetailBooking(booking)}
                        className="w-full text-left rounded-lg border border-[var(--border-color)] p-3 hover:bg-[var(--bg-secondary)] transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            {booking.facility?.name ?? 'Facility'}
                          </p>
                          <Badge className={STATUS_COLORS[booking.status] || ''}>
                            {booking.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-[var(--text-tertiary)] mt-1">
                          {format(new Date(booking.startTime), 'h:mm a')} –{' '}
                          {format(new Date(booking.endTime), 'h:mm a')}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </aside>
        </section>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings yet"
          description="Request a facility booking to get started."
          action={{ label: 'New booking', onClick: () => setShowForm(true) }}
        />
      ) : (
        <section className="space-y-3" aria-label="Bookings list">
          {items.map((item) => (
            <article key={item.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-[var(--text-primary)]">
                      {item.facility?.name ?? 'Facility booking'}
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">{item.purpose}</p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-2">
                      {new Date(item.startTime).toLocaleString()} →{' '}
                      {new Date(item.endTime).toLocaleString()}
                    </p>
                  </div>
                  <Badge className={STATUS_COLORS[item.status] || ''}>{item.status}</Badge>
                </div>
              </Card>
            </article>
          ))}
        </section>
      )}

      <Modal
        open={!!detailBooking}
        onClose={() => setDetailBooking(null)}
        title="Booking details"
        size="sm"
      >
        {detailBooking && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-[var(--text-tertiary)]">Facility</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {detailBooking.facility?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-tertiary)]">Purpose</dt>
              <dd className="text-[var(--text-primary)]">{detailBooking.purpose}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-tertiary)]">Time</dt>
              <dd className="text-[var(--text-primary)]">
                {new Date(detailBooking.startTime).toLocaleString()} →{' '}
                {new Date(detailBooking.endTime).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-tertiary)]">Status</dt>
              <dd>
                <Badge className={STATUS_COLORS[detailBooking.status] || ''}>
                  {detailBooking.status}
                </Badge>
              </dd>
            </div>
            {detailBooking.rejectionReason && (
              <div>
                <dt className="text-[var(--text-tertiary)]">Rejection reason</dt>
                <dd className="text-[var(--text-primary)]">{detailBooking.rejectionReason}</dd>
              </div>
            )}
          </dl>
        )}
      </Modal>
    </div>
  )
}
