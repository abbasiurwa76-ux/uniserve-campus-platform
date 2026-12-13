import { FormEvent, useEffect, useState } from 'react'
import { FileText } from 'lucide-react'
import { complaintsApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { Priority, STATUS_COLORS } from '@/utils/constants'
import type { Complaint } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

const priorityOptions = Object.values(Priority).map((p) => ({ value: p, label: p }))

export function ComplaintsPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    priority: Priority.MEDIUM,
  })

  const load = async () => {
    setLoading(true)
    try {
      const res = await complaintsApi.getAll({ page: 1, limit: 20 })
      setItems(res.data ?? [])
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
    if (!form.title.trim() || form.title.trim().length < 5) {
      dispatch(addToast({ type: 'error', message: 'Title must be at least 5 characters' }))
      return
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      dispatch(addToast({ type: 'error', message: 'Description must be at least 10 characters' }))
      return
    }

    setSubmitting(true)
    try {
      await complaintsApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim() || undefined,
        priority: form.priority,
      })
      dispatch(addToast({ type: 'success', message: 'Complaint submitted' }))
      setForm({ title: '', description: '', location: '', priority: Priority.MEDIUM })
      setShowForm(false)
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
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Complaints</h1>
          <p className="text-[var(--text-secondary)]">Track and submit campus complaints</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Cancel' : 'New complaint'}
        </Button>
      </header>

      {showForm && (
        <section aria-label="Submit complaint">
          <Card>
            <CardHeader>
              <CardTitle>Submit complaint</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Input
                  id="complaint-title"
                  label="Title"
                  required
                  minLength={5}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
                <Textarea
                  id="complaint-description"
                  label="Description"
                  required
                  minLength={10}
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
                <Input
                  id="complaint-location"
                  label="Location (optional)"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                />
                <Select
                  id="complaint-priority"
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
          icon={FileText}
          title="No complaints yet"
          description="Submit your first complaint to get help from campus services."
          action={{ label: 'New complaint', onClick: () => setShowForm(true) }}
        />
      ) : (
        <section className="space-y-3" aria-label="Complaints list">
          {items.map((item) => (
            <article key={item.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-[var(--text-primary)]">{item.title}</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1 line-clamp-2">
                      {item.description}
                    </p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-2">
                      {new Date(item.createdAt).toLocaleString()}
                      {item.location ? ` · ${item.location}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={STATUS_COLORS[item.status] || ''}>{item.status}</Badge>
                    <Badge variant="warning">{item.priority}</Badge>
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
