import { FormEvent, useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { teacherReviewsApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { UserRole } from '@/utils/constants'
import type { TeacherReview } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

const ratingOptions = [1, 2, 3, 4, 5].map((n) => ({
  value: String(n),
  label: `${n} star${n > 1 ? 's' : ''}`,
}))

export function TeacherReviewsPage() {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const canSubmit = user?.role === UserRole.STUDENT

  const [items, setItems] = useState<TeacherReview[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    teacherName: '',
    department: '',
    courseCode: '',
    rating: '5',
    comment: '',
    isAnonymous: true,
  })

  const load = async () => {
    setLoading(true)
    try {
      const res = await teacherReviewsApi.getAll({ page: 1, limit: 30 })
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
    setSubmitting(true)
    try {
      await teacherReviewsApi.create({
        teacherName: form.teacherName,
        department: form.department,
        courseCode: form.courseCode || undefined,
        rating: Number(form.rating),
        comment: form.comment,
        isAnonymous: form.isAnonymous,
      })
      dispatch(addToast({ type: 'success', message: 'Review submitted' }))
      setShowForm(false)
      setForm({
        teacherName: '',
        department: '',
        courseCode: '',
        rating: '5',
        comment: '',
        isAnonymous: true,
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Teacher Reviews</h1>
          <p className="text-[var(--text-secondary)]">Read and share course feedback</p>
        </div>
        {canSubmit && (
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'Write review'}
          </Button>
        )}
      </div>

      {showForm && canSubmit && (
        <Card>
          <CardHeader>
            <CardTitle>Submit review</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Teacher name"
                required
                value={form.teacherName}
                onChange={(e) => setForm((f) => ({ ...f, teacherName: e.target.value }))}
              />
              <Input
                label="Department"
                required
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
              />
              <Input
                label="Course code (optional)"
                value={form.courseCode}
                onChange={(e) => setForm((f) => ({ ...f, courseCode: e.target.value }))}
              />
              <Select
                label="Rating"
                options={ratingOptions}
                value={form.rating}
                onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
              />
              <Textarea
                label="Comment"
                required
                rows={4}
                value={form.comment}
                onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
              />
              <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={form.isAnonymous}
                  onChange={(e) => setForm((f) => ({ ...f, isAnonymous: e.target.checked }))}
                />
                Submit anonymously
              </label>
              <Button type="submit" loading={submitting}>
                Submit review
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
          icon={Star}
          title="No reviews yet"
          description={
            canSubmit
              ? 'Be the first to leave a teacher review.'
              : 'Reviews will appear here once students submit them.'
          }
          action={
            canSubmit
              ? { label: 'Write review', onClick: () => setShowForm(true) }
              : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">
                    {item.teacherName}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    {item.department}
                    {item.courseCode ? ` · ${item.courseCode}` : ''}
                  </p>
                  <p className="text-sm text-[var(--text-primary)] mt-2">{item.comment}</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-2">
                    {item.isAnonymous ? 'Anonymous' : item.student?.name ?? 'Student'} ·{' '}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="warning">
                  <Star className="w-3 h-3 mr-1 inline" />
                  {item.rating}/5
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
