import { FormEvent, useEffect, useState } from 'react'
import { Building2 } from 'lucide-react'
import { facilitiesApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { Facility } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

function placeLabel(facility: Facility): string {
  const parts = [facility.location, facility.building, facility.roomNumber].filter(Boolean)
  return parts.length ? parts.join(' · ') : '—'
}

export function AdminFacilitiesPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<Facility[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    name: '',
    type: '',
    building: '',
    roomNumber: '',
    capacity: '20',
    description: '',
  })

  const load = async () => {
    setLoading(true)
    try {
      const list = await facilitiesApi.getAll(false)
      setItems(list)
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
    if (!form.name.trim()) {
      dispatch(addToast({ type: 'error', message: 'Name is required' }))
      return
    }
    if (!form.type.trim()) {
      dispatch(addToast({ type: 'error', message: 'Type is required' }))
      return
    }

    setSubmitting(true)
    try {
      const capacity = Number(form.capacity)
      await facilitiesApi.create({
        name: form.name.trim(),
        type: form.type.trim(),
        building: form.building.trim() || undefined,
        roomNumber: form.roomNumber.trim() || undefined,
        capacity: Number.isFinite(capacity) && capacity >= 0 ? capacity : 0,
        description: form.description.trim() || undefined,
        isAvailable: true,
      })
      dispatch(addToast({ type: 'success', message: 'Facility created' }))
      setShowForm(false)
      setForm({
        name: '',
        type: '',
        building: '',
        roomNumber: '',
        capacity: '20',
        description: '',
      })
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Facilities</h1>
          <p className="text-[var(--text-secondary)]">Manage campus rooms, labs, and halls</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Cancel' : 'Add facility'}
        </Button>
      </header>

      {showForm && (
        <section aria-label="Create facility">
          <Card>
            <CardHeader>
              <CardTitle>Create facility</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreate}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
                noValidate
              >
                <Input
                  id="facility-name"
                  label="Name"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
                <Input
                  id="facility-type"
                  label="Type"
                  required
                  placeholder="Lab, Hall, Room…"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                />
                <Input
                  id="facility-building"
                  label="Building"
                  value={form.building}
                  onChange={(e) => setForm((f) => ({ ...f, building: e.target.value }))}
                />
                <Input
                  id="facility-room"
                  label="Room number"
                  value={form.roomNumber}
                  onChange={(e) => setForm((f) => ({ ...f, roomNumber: e.target.value }))}
                />
                <Input
                  id="facility-capacity"
                  label="Capacity"
                  type="number"
                  min={0}
                  value={form.capacity}
                  onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
                />
                <div className="md:col-span-2">
                  <Textarea
                    id="facility-description"
                    label="Description"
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
      ) : items.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No facilities yet"
          description="Add a facility so students can request bookings."
          action={{ label: 'Add facility', onClick: () => setShowForm(true) }}
        />
      ) : (
        <section className="space-y-3" aria-label="Facilities list">
          {items.map((facility) => (
            <article key={facility.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-[var(--text-primary)]">{facility.name}</h2>
                      <Badge variant="primary">{facility.type}</Badge>
                      <Badge variant={facility.isAvailable ? 'success' : 'danger'}>
                        {facility.isAvailable ? 'Available' : 'Unavailable'}
                      </Badge>
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      {placeLabel(facility)} · Cap {facility.capacity}
                    </p>
                    {facility.description && (
                      <p className="text-xs text-[var(--text-tertiary)] mt-2">
                        {facility.description}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
