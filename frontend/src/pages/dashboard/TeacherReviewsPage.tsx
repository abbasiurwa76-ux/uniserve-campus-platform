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
    if (!form.teacherName.trim()) {
      dispatch(addToast({ type: 'error', message: 'Teacher name is required' }))
      return
    }
    if (!form.department.trim()) {
      dispatch(addToast({ type: 'error', message: 'Department is required' }))
      return
    }
    const rating = Number(form.rating)
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      dispatch(addToast({ type: 'error', message: 'Rating must be between 1 and 5' }))
      return
    }
    if (!form.comment.trim() || form.comment.trim().length < 5) {
      dispatch(addToast({ type: 'error', message: 'Comment must be at least 5 characters' }))
      return
    }

    setSubmitting(true)
    try {
      await teacherReviewsApi.create({
        teacherName: form.teacherName.trim(),
        department: form.department.trim(),
        courseCode: form.courseCode.trim() || undefined,
        rating,
        comment: form.comment.trim(),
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
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Teacher Reviews</h1>
          <p className="text-[var(--text-secondary)]">Read and share course feedback</p>
        </div>
        {canSubmit && (
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'Write review'}
          </Button>
        )}
      </header>

      {showForm && canSubmit && (
        <section aria-label="Submit review">
          <Card>
            <CardHeader>
              <CardTitle>Submit review</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Input
                  id="review-teacher-name"
                  label="Teacher name"
                  required
                  minLength={2}
                  value={form.teacherName}
                  onChange={(e) => setForm((f) => ({ ...f, teacherName: e.target.value }))}
                />
                <Input
                  id="review-department"
                  label="Department"
                  required
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                />
                <Input
                  id="review-course-code"
                  label="Course code (optional)"
                  value={form.courseCode}
                  onChange={(e) => setForm((f) => ({ ...f, courseCode: e.target.value }))}
                />
                <Select
                  id="review-rating"
                  label="Rating"
                  options={ratingOptions}
                  value={form.rating}
                  onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
                />
                <Textarea
                  id="review-comment"
                  label="Comment"
                  required
                  minLength={5}
                  rows={4}
                  value={form.comment}
                  onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                />
                <label
                  htmlFor="review-anonymous"
                  className="flex items-center gap-2 text-sm text-[var(--text-secondary)]"
                >
                  <input
                    id="review-anonymous"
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
        </section>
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
        <section className="space-y-3" aria-label="Teacher reviews list">
          {items.map((item) => (
            <article key={item.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-[var(--text-primary)]">
                      {item.teacherName}
                    </h2>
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
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
