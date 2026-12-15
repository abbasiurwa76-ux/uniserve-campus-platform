import { FormEvent, useEffect, useState } from 'react'
import { Megaphone } from 'lucide-react'
import { announcementsApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { UserRole } from '@/utils/constants'
import type { Announcement } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

export function AnnouncementsPage() {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  // Admins broadcast campus-wide; officers post to their own department.
  const canPost = user?.role === UserRole.ADMIN || user?.role === UserRole.DEPARTMENT_OFFICER

  const [items, setItems] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', content: '' })

  const load = async () => {
    setLoading(true)
    try {
      const res = await announcementsApi.getAll({ page: 1, limit: 30 })
      setItems(res.data ?? [])
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [dispatch])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || form.title.trim().length < 3) {
      dispatch(addToast({ type: 'error', message: 'Title must be at least 3 characters' }))
      return
    }
    if (!form.content.trim() || form.content.trim().length < 10) {
      dispatch(addToast({ type: 'error', message: 'Content must be at least 10 characters' }))
      return
    }
    setSubmitting(true)
    try {
      await announcementsApi.create({
        title: form.title.trim(),
        content: form.content.trim(),
        isActive: true,
      })
      dispatch(addToast({ type: 'success', message: 'Announcement posted' }))
      setForm({ title: '', content: '' })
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
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Announcements</h1>
          <p className="text-[var(--text-secondary)]">Official campus updates</p>
        </div>
        {canPost && (
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'Post announcement'}
          </Button>
        )}
      </header>

      {showForm && canPost && (
        <section aria-label="Post announcement">
          <Card>
            <CardHeader>
              <CardTitle>Post announcement</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Input
                  id="announcement-title"
                  label="Title"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
                <Textarea
                  id="announcement-content"
                  label="Content"
                  required
                  minLength={10}
                  rows={5}
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                />
                <Button type="submit" loading={submitting}>
                  Publish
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
          icon={Megaphone}
          title="No announcements"
          description="When the admin posts updates, they will appear here."
        />
      ) : (
        <section className="space-y-3" aria-label="Announcement list">
          {items.map((item) => (
            <article key={item.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-[var(--text-primary)]">{item.title}</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-2 whitespace-pre-wrap">
                      {item.content}
                    </p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-3">
                      {item.createdBy?.name ?? 'Campus admin'} ·{' '}
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {item.targetRole && <Badge variant="info">{item.targetRole}</Badge>}
                    <Badge variant={item.isActive ? 'success' : 'default'}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </Badge>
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
