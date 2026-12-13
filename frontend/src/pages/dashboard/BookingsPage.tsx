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
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { cn } from '@/lib/cn'

type ViewMode = 'list' | 'calendar'

export function BookingsPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<Booking[]>([])
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [view, setView] = useState<ViewMode>('list')
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()))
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
      ? facilities.map((f) => ({ value: f.id, label: `${f.name} (${f.location})` }))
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
                <Input
                  id="booking-start"
                  label="Start"
                  type="datetime-local"
                  required
                  value={form.startTime}
                  onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                />
                <Input
                  id="booking-end"
                  label="End"
                  type="datetime-local"
                  required
                  value={form.endTime}
                  onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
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
        <section aria-label="Bookings calendar" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setMonthCursor((m) => addMonths(m, -1))}
            >
              Previous
            </Button>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {format(monthCursor, 'MMMM yyyy')}
            </h2>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setMonthCursor((m) => addMonths(m, 1))}
            >
              Next
            </Button>
          </div>

          <Card className="overflow-x-auto p-2">
            <table className="w-full min-w-[640px] border-collapse table-fixed">
              <thead>
                <tr>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <th
                      key={day}
                      scope="col"
                      className="p-2 text-xs font-medium text-[var(--text-tertiary)]"
                    >
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: calendarDays.length / 7 }).map((_, weekIdx) => (
                  <tr key={weekIdx}>
                    {calendarDays.slice(weekIdx * 7, weekIdx * 7 + 7).map((day) => {
                      const key = format(day, 'yyyy-MM-dd')
                      const dayBookings = bookingsByDay.get(key) ?? []
                      return (
                        <td
                          key={key}
                          className={cn(
                            'align-top border border-[var(--border-color)] p-2 h-28',
                            !isSameMonth(day, monthCursor) && 'bg-[var(--bg-tertiary)]/40'
                          )}
                        >
                          <div
                            className={cn(
                              'text-xs font-medium mb-1',
                              isSameDay(day, new Date())
                                ? 'text-brand-primary'
                                : 'text-[var(--text-secondary)]'
                            )}
                          >
                            {format(day, 'd')}
                          </div>
                          <ul className="space-y-1">
                            {dayBookings.slice(0, 3).map((booking) => (
                              <li key={booking.id}>
                                <span className="block truncate rounded px-1 py-0.5 text-[10px] bg-brand-primary/10 text-[var(--text-primary)]">
                                  {booking.facility?.name ?? 'Booking'} ·{' '}
                                  {format(new Date(booking.startTime), 'HH:mm')}
                                </span>
                              </li>
                            ))}
                            {dayBookings.length > 3 && (
                              <li className="text-[10px] text-[var(--text-tertiary)]">
                                +{dayBookings.length - 3} more
                              </li>
                            )}
                          </ul>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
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
    </div>
  )
}
