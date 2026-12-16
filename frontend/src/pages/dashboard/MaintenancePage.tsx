import { FormEvent, useEffect, useState } from 'react'
import { Wrench } from 'lucide-react'
import { maintenanceApi, facilitiesApi, getErrorMessage, usersApi } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { Priority, PRIORITY_COLORS, STATUS_COLORS, UserRole } from '@/utils/constants'
import { formatEnumValue } from '@/utils/format'
import type { User } from '@/types'
import type { Facility, MaintenanceRequest } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

const priorityOptions = Object.values(Priority).map((p) => ({ value: p, label: p }))

// Mirrors MAINTENANCE_TRANSITIONS in the backend service.
const NEXT_STATUS: Record<string, string[]> = {
  REPORTED: ['CANCELLED'],
  ASSIGNED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'ASSIGNED'],
}
const ASSIGNABLE = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS']

function MaintenanceActions({
  item,
  staff,
  onChanged,
}: {
  item: MaintenanceRequest
  staff: User[]
  onChanged: () => Promise<void>
}) {
  const dispatch = useAppDispatch()
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true)
    try {
      await fn()
      dispatch(addToast({ type: 'success', message: msg }))
      await onChanged()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setBusy(false)
    }
  }
  const next = NEXT_STATUS[item.status] ?? []
  if (!next.length && !ASSIGNABLE.includes(item.status)) return null
  return (
    <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-[var(--border-color)] pt-3">
      {ASSIGNABLE.includes(item.status) && (
        <Select
          aria-label="Assign technician"
          className="w-48"
          disabled={busy}
          value=""
          onChange={(e) => e.target.value && run(() => maintenanceApi.assign(item.id, e.target.value), 'Assigned')}
          options={[
            { value: '', label: item.assignedTo ? `Reassign (${item.assignedTo.name})` : 'Assign to…' },
            ...staff.filter((u) => u.id !== item.assignedToId).map((u) => ({ value: u.id, label: u.name })),
          ]}
        />
      )}
      {next.map((st) => (
        <Button
          key={st}
          size="sm"
          variant={st === 'CANCELLED' ? 'ghost' : st === 'COMPLETED' ? 'success' : 'secondary'}
          disabled={busy || (st === 'ASSIGNED' && !item.assignedToId)}
          onClick={() => run(() => maintenanceApi.updateStatus(item.id, st), `Marked ${formatEnumValue(st).toLowerCase()}`)}
        >
          {st === 'ASSIGNED' ? 'Back to assigned' : formatEnumValue(st)}
        </Button>
      ))}
    </div>
  )
}

export function MaintenancePage() {
  const dispatch = useAppDispatch()
  const user = useAppSelector((s) => s.auth.user)
  // Only admins and Maintenance department officers run the workflow (enforced by the API too).
  const canManage =
    user?.role === UserRole.ADMIN ||
    (user?.role === UserRole.DEPARTMENT_OFFICER && user?.department?.code === 'MAINTENANCE')
  const [staff, setStaff] = useState<User[]>([])
  const [items, setItems] = useState<MaintenanceRequest[]>([])
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    facilityId: '',
    priority: Priority.MEDIUM,
  })

  const load = async () => {
    setLoading(true)
    try {
      const [res, facilitiesList] = await Promise.all([
        maintenanceApi.getAll({ page: 1, limit: 20 }),
        facilitiesApi.getAll(true).catch(() => [] as Facility[]),
      ])
      setItems(res.data ?? [])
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

  useEffect(() => {
    if (canManage) usersApi.getStaff(user?.departmentId ?? undefined).then(setStaff).catch(() => setStaff([]))
  }, [canManage, user?.departmentId])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || form.title.trim().length < 3) {
      dispatch(addToast({ type: 'error', message: 'Title must be at least 3 characters' }))
      return
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      dispatch(addToast({ type: 'error', message: 'Description must be at least 10 characters' }))
      return
    }
    if (!form.facilityId) {
      dispatch(addToast({ type: 'error', message: 'Facility is required' }))
      return
    }

    setSubmitting(true)
    try {
      await maintenanceApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        facilityId: form.facilityId,
        priority: form.priority,
      })
      dispatch(addToast({ type: 'success', message: 'Maintenance request created' }))
      setShowForm(false)
      setForm((f) => ({
        ...f,
        title: '',
        description: '',
        priority: Priority.MEDIUM,
      }))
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
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Maintenance</h1>
          <p className="text-[var(--text-secondary)]">Report and track facility issues</p>
        </div>
        {user?.role !== UserRole.ADMIN && (
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'New request'}
          </Button>
        )}
      </header>

      {showForm && (
        <section aria-label="Create maintenance request">
          <Card>
            <CardHeader>
              <CardTitle>Create maintenance request</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Input
                  id="maintenance-title"
                  label="Title"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
                <Textarea
                  id="maintenance-description"
                  label="Description"
                  required
                  minLength={10}
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
                {facilities.length > 0 ? (
                  <Select
                    id="maintenance-facility"
                    label="Facility"
                    options={facilities.map((f) => ({
                      value: f.id,
                      label: `${f.name} (${f.location})`,
                    }))}
                    value={form.facilityId}
                    onChange={(e) => setForm((f) => ({ ...f, facilityId: e.target.value }))}
                  />
                ) : (
                  <Input
                    id="maintenance-facility-id"
                    label="Facility ID"
                    required
                    placeholder="UUID of facility"
                    value={form.facilityId}
                    onChange={(e) => setForm((f) => ({ ...f, facilityId: e.target.value }))}
                  />
                )}
                <Select
                  id="maintenance-priority"
                  label="Priority"
                  options={priorityOptions}
                  value={form.priority}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, priority: e.target.value as Priority }))
                  }
                />
                <Button type="submit" loading={submitting}>
                  Submit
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
      ) : items.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No maintenance requests"
          description="Report a facility issue to get started."
          action={{ label: 'New request', onClick: () => setShowForm(true) }}
        />
      ) : (
        <section className="space-y-3" aria-label="Maintenance requests">
          {items.map((item) => (
            <article key={item.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-[var(--text-primary)]">{item.title}</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">{item.description}</p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-2">
                      {item.facility?.name ?? item.facilityId} ·{' '}
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={STATUS_COLORS[item.status] || ''}>{formatEnumValue(item.status)}</Badge>
                    <Badge className={PRIORITY_COLORS[item.priority] || ''}>{formatEnumValue(item.priority)}</Badge>
                  </div>
                </div>
                {item.assignedTo && (
                  <p className="mt-2 text-xs text-[var(--text-tertiary)]">Assigned to {item.assignedTo.name}</p>
                )}
                {canManage && <MaintenanceActions item={item} staff={staff} onChanged={load} />}
              </Card>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
