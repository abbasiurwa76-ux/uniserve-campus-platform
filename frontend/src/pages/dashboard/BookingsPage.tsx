import { FormEvent, useEffect, useState } from 'react'
import { Calendar } from 'lucide-react'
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

export function BookingsPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<Booking[]>([])
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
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
        bookingsApi.getAll({ page: 1, limit: 20 }),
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.facilityId) {
      dispatch(addToast({ type: 'error', message: 'Select a facility' }))
      return
    }
    setSubmitting(true)
    try {
      await bookingsApi.create({
        facilityId: form.facilityId,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        purpose: form.purpose,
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Bookings</h1>
          <p className="text-[var(--text-secondary)]">Reserve campus facilities</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Cancel' : 'New booking'}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Request booking</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {facilities.length > 0 ? (
                <Select
                  label="Facility"
                  options={facilityOptions}
                  value={form.facilityId}
                  onChange={(e) => setForm((f) => ({ ...f, facilityId: e.target.value }))}
                />
              ) : (
                <Input
                  label="Facility ID"
                  required
                  placeholder="UUID of facility"
                  value={form.facilityId}
                  onChange={(e) => setForm((f) => ({ ...f, facilityId: e.target.value }))}
                />
              )}
              <Input
                label="Start"
                type="datetime-local"
                required
                value={form.startTime}
                onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
              />
              <Input
                label="End"
                type="datetime-local"
                required
                value={form.endTime}
                onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
              />
              <Textarea
                label="Purpose"
                required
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
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings yet"
          description="Request a facility booking to get started."
          action={{ label: 'New booking', onClick: () => setShowForm(true) }}
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">
                    {item.facility?.name ?? 'Facility booking'}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">{item.purpose}</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-2">
                    {new Date(item.startTime).toLocaleString()} →{' '}
                    {new Date(item.endTime).toLocaleString()}
                  </p>
                </div>
                <Badge className={STATUS_COLORS[item.status] || ''}>{item.status}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
