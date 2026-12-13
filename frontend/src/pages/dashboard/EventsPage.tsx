import { FormEvent, useEffect, useMemo, useState } from 'react'
import { PartyPopper } from 'lucide-react'
import { eventsApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { UserRole } from '@/utils/constants'
import type { CampusEvent, EventRegistration } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

export function EventsPage() {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const canCreate = user?.role === UserRole.FACULTY || user?.role === UserRole.ADMIN

  const [items, setItems] = useState<CampusEvent[]>([])
  const [registrations, setRegistrations] = useState<EventRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    startTime: '',
    endTime: '',
    capacity: '50',
  })

  const registeredIds = useMemo(() => {
    const ids = new Set<string>()
    registrations.forEach((r) => {
      if (r.status !== 'CANCELLED') ids.add(r.eventId)
    })
    return ids
  }, [registrations])

  const load = async () => {
    setLoading(true)
    try {
      const [eventsRes, regs] = await Promise.all([
        eventsApi.getAll({ page: 1, limit: 30 }),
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
    setSubmitting(true)
    try {
      await eventsApi.create({
        title: form.title,
        description: form.description,
        location: form.location,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        capacity: Number(form.capacity),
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
      })
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (id: string) => {
    setActionId(id)
    try {
      await eventsApi.register(id)
      dispatch(addToast({ type: 'success', message: 'Registered for event' }))
      await load()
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Events</h1>
          <p className="text-[var(--text-secondary)]">Discover and register for campus events</p>
        </div>
        {canCreate && (
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'Create event'}
          </Button>
        )}
      </div>

      {showForm && canCreate && (
        <Card>
          <CardHeader>
            <CardTitle>Create event</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Title"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
              <Input
                label="Location"
                required
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              />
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
              <Input
                label="Capacity"
                type="number"
                min={1}
                required
                value={form.capacity}
                onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
              />
              <div className="md:col-span-2">
                <Textarea
                  label="Description"
                  required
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
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={PartyPopper}
          title="No events yet"
          description="Campus events will show up here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isRegistered = registeredIds.has(item.id)
            return (
              <Card key={item.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[var(--text-primary)]">{item.title}</h3>
                      <Badge variant="info">{item.status}</Badge>
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">{item.description}</p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-2">
                      {item.location} · {new Date(item.startTime).toLocaleString()} →{' '}
                      {new Date(item.endTime).toLocaleString()}
                      {typeof item.registrationCount === 'number'
                        ? ` · ${item.registrationCount}/${item.capacity} registered`
                        : ` · Cap ${item.capacity}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {isRegistered ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={actionId === item.id}
                        onClick={() => handleCancel(item.id)}
                      >
                        Cancel registration
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        loading={actionId === item.id}
                        onClick={() => handleRegister(item.id)}
                        disabled={item.status === 'CANCELLED' || item.status === 'COMPLETED'}
                      >
                        Register
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
