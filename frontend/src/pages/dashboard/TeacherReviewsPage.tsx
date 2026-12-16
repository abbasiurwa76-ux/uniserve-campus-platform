import { FormEvent, useEffect, useMemo, useState } from 'react'
import { Star } from 'lucide-react'
import { teacherReviewsApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import {
  ModerationStatus,
  REVIEW_DEPARTMENTS,
  STATUS_COLORS,
  UserRole,
} from '@/utils/constants'
import {
  OTHER_COURSE_VALUE,
  REVIEW_COURSE_OPTIONS,
} from '@/utils/courses'
import type { TeacherRatingSummary, TeacherReview } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { cn } from '@/lib/cn'

const ratingOptions = [1, 2, 3, 4, 5].map((n) => ({
  value: String(n),
  label: `${n} star${n > 1 ? 's' : ''}`,
}))

const departmentFilterOptions = [
  { value: '', label: 'All departments' },
  ...REVIEW_DEPARTMENTS.map((d) => ({ value: d, label: d })),
]

const departmentFormOptions = [
  { value: '', label: 'Select department' },
  ...REVIEW_DEPARTMENTS.map((d) => ({ value: d, label: d })),
]

const minRatingOptions = [
  { value: '', label: 'Any rating' },
  { value: '3', label: '3+ stars' },
  { value: '4', label: '4+ stars' },
  { value: '5', label: '5 stars' },
]

const sortOptions = [
  { value: 'newest', label: 'Newest' },
  { value: 'highest', label: 'Highest rating' },
]

type SortMode = 'newest' | 'highest'

function computeSummaryFromItems(items: TeacherReview[]): TeacherRatingSummary[] {
  const map = new Map<string, { sum: number; count: number; department: string }>()
  for (const item of items) {
    if (
      item.moderationStatus &&
      item.moderationStatus !== ModerationStatus.APPROVED
    ) {
      continue
    }
    const key = `${item.teacherName}::${item.department}`
    const prev = map.get(key) ?? { sum: 0, count: 0, department: item.department }
    map.set(key, {
      sum: prev.sum + item.rating,
      count: prev.count + 1,
      department: item.department,
    })
  }
  return Array.from(map.entries())
    .map(([key, v]) => ({
      teacherName: key.split('::')[0],
      department: v.department,
      averageRating: Number((v.sum / v.count).toFixed(2)),
      reviewCount: v.count,
    }))
    .sort((a, b) => b.averageRating - a.averageRating)
}

export function TeacherReviewsPage() {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const canSubmit = user?.role === UserRole.STUDENT

  const [items, setItems] = useState<TeacherReview[]>([])
  const [summary, setSummary] = useState<TeacherRatingSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [filters, setFilters] = useState({
    department: '',
    teacherName: '',
    minRating: '',
  })
  const [sortMode, setSortMode] = useState<SortMode>('newest')
  const [courseSelect, setCourseSelect] = useState('')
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
      const sortBy = sortMode === 'highest' ? 'rating' : 'createdAt'
      const [listRes, summaryRes] = await Promise.all([
        teacherReviewsApi.getAll({
          page: 1,
          limit: 50,
          department: filters.department || undefined,
          teacherName: filters.teacherName.trim() || undefined,
          sortBy,
          sortOrder: 'DESC',
        }),
        teacherReviewsApi.getSummary().catch(() => null),
      ])

      const loaded = listRes.data ?? []
      setItems(loaded)

      if (summaryRes && Array.isArray(summaryRes) && summaryRes.length > 0) {
        setSummary(summaryRes)
      } else {
        setSummary(computeSummaryFromItems(loaded))
      }
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when sort changes
  }, [sortMode])

  const filteredItems = useMemo(() => {
    const min = filters.minRating ? Number(filters.minRating) : 0
    if (!min) return items
    return items.filter((item) => item.rating >= min)
  }, [items, filters.minRating])

  const resetForm = () => {
    setForm({
      teacherName: '',
      department: '',
      courseCode: '',
      rating: '5',
      comment: '',
      isAnonymous: true,
    })
    setCourseSelect('')
  }

  const setRating = (value: number | string) => {
    setForm((f) => ({ ...f, rating: String(value) }))
  }

  const handleCourseSelect = (value: string) => {
    setCourseSelect(value)
    if (!value || value === OTHER_COURSE_VALUE) {
      setForm((f) => ({ ...f, courseCode: '' }))
      return
    }
    setForm((f) => ({ ...f, courseCode: value }))
  }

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

    const courseCode = form.courseCode.trim() || undefined

    setSubmitting(true)
    try {
      const created = await teacherReviewsApi.create({
        teacherName: form.teacherName.trim(),
        department: form.department.trim(),
        courseCode,
        rating,
        comment: form.comment.trim(),
        isAnonymous: form.isAnonymous,
      })
      dispatch(
        addToast({
          type: 'success',
          message:
            created.moderationStatus === 'SPAM'
              ? 'Review submitted. Our AI held it for a quick check by an admin. You will be notified.'
              : 'Review published. Thanks for helping other students.',
        })
      )
      setShowForm(false)
      resetForm()
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setSubmitting(false)
    }
  }

  const showModerationBadge = (item: TeacherReview) => {
    if (!item.moderationStatus) return false
    const isOwn = Boolean(user?.id && item.studentId === user.id)
    const pendingLike =
      item.moderationStatus === ModerationStatus.PENDING ||
      item.moderationStatus === ModerationStatus.AI_APPROVED ||
      item.moderationStatus === ModerationStatus.SPAM ||
      item.moderationStatus === ModerationStatus.REJECTED
    // Non-approved rows only appear for the author (or admin), so treat pending as own
    return isOwn || pendingLike
  }

  const topSummary = summary.slice(0, 6)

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

      {topSummary.length > 0 && (
        <section aria-label="Teacher rating summary">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {topSummary.map((row) => (
              <Card key={`${row.teacherName}-${row.department}`} className="p-4">
                <p className="font-semibold text-[var(--text-primary)]">{row.teacherName}</p>
                <p className="text-sm text-[var(--text-secondary)] mt-0.5">{row.department}</p>
                <div className="flex items-center gap-2 mt-3">
                  <Badge variant="warning">
                    <Star className="w-3 h-3 mr-1 inline fill-current" />
                    {row.averageRating.toFixed(1)}/5
                  </Badge>
                  <span className="text-xs text-[var(--text-tertiary)]">
                    {row.reviewCount} review{row.reviewCount === 1 ? '' : 's'}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Filters">
        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <Select
              id="reviews-filter-department"
              label="Department"
              options={departmentFilterOptions}
              value={filters.department}
              onChange={(e) =>
                setFilters((f) => ({ ...f, department: e.target.value }))
              }
            />
            <Input
              id="reviews-filter-teacher"
              label="Teacher name"
              placeholder="Search teacher..."
              value={filters.teacherName}
              onChange={(e) =>
                setFilters((f) => ({ ...f, teacherName: e.target.value }))
              }
            />
            <Select
              id="reviews-filter-min-rating"
              label="Min rating"
              options={minRatingOptions}
              value={filters.minRating}
              onChange={(e) =>
                setFilters((f) => ({ ...f, minRating: e.target.value }))
              }
            />
            <Select
              id="reviews-sort"
              label="Sort"
              options={sortOptions}
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
            />
            <div className="flex items-end">
              <Button type="button" onClick={load} variant="secondary" className="w-full">
                Apply filters
              </Button>
            </div>
          </div>
        </Card>
      </section>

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
                <Select
                  id="review-department"
                  label="Department"
                  required
                  options={departmentFormOptions}
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                />
                <Select
                  id="review-course-code"
                  label="Course code (optional)"
                  options={REVIEW_COURSE_OPTIONS}
                  value={courseSelect}
                  onChange={(e) => handleCourseSelect(e.target.value)}
                />
                {courseSelect === OTHER_COURSE_VALUE && (
                  <Input
                    id="review-course-code-other"
                    label="Custom course code"
                    placeholder="Leave blank for none, or e.g. CS999"
                    value={form.courseCode}
                    onChange={(e) => setForm((f) => ({ ...f, courseCode: e.target.value }))}
                  />
                )}

                <div>
                  <p
                    id="review-rating-label"
                    className="block text-sm font-medium text-[var(--text-primary)] mb-1.5"
                  >
                    Rating
                  </p>
                  <div
                    role="radiogroup"
                    aria-labelledby="review-rating-label"
                    className="flex items-center gap-1"
                  >
                    {[1, 2, 3, 4, 5].map((n) => {
                      const active = Number(form.rating) >= n
                      return (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={Number(form.rating) === n}
                          aria-label={`${n} star${n > 1 ? 's' : ''}`}
                          onClick={() => setRating(n)}
                          className={cn(
                            'p-1 rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40',
                            active
                              ? 'text-amber-500'
                              : 'text-[var(--text-tertiary)] hover:text-amber-400'
                          )}
                        >
                          <Star
                            className={cn('w-7 h-7', active && 'fill-current')}
                          />
                        </button>
                      )
                    })}
                  </div>
                  {/* Native select kept for keyboard / AT users */}
                  <div className="sr-only">
                    <Select
                      id="review-rating"
                      label="Rating"
                      options={ratingOptions}
                      value={form.rating}
                      onChange={(e) => setRating(e.target.value)}
                    />
                  </div>
                </div>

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
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          description={
            canSubmit
              ? 'Be the first to leave a teacher review, or adjust your filters.'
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
          {filteredItems.map((item) => (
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
                    <div className="flex items-center gap-0.5 mt-2 text-amber-500" aria-hidden>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={cn(
                            'w-3.5 h-3.5',
                            n <= item.rating ? 'fill-current' : 'text-[var(--text-tertiary)]'
                          )}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[var(--text-primary)] mt-2">{item.comment}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <p className="text-xs text-[var(--text-tertiary)]">
                        {item.isAnonymous ? 'Anonymous' : item.student?.name ?? 'Student'} ·{' '}
                        {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                      {showModerationBadge(item) && item.moderationStatus && (
                        <Badge className={STATUS_COLORS[item.moderationStatus] || ''}>
                          {item.moderationStatus.replace(/_/g, ' ')}
                        </Badge>
                      )}
                    </div>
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
