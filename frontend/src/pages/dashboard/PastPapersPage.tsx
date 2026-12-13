import { FormEvent, useEffect, useState } from 'react'
import { BookOpen, Download } from 'lucide-react'
import { pastPapersApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { STATUS_COLORS, UserRole } from '@/utils/constants'
import type { PastPaper } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

export function PastPapersPage() {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  // Students/officers can upload; content stays pending until admin approval
  const canUpload =
    user?.role === UserRole.STUDENT ||
    user?.role === UserRole.FACULTY ||
    user?.role === UserRole.DEPARTMENT_OFFICER ||
    user?.role === UserRole.ADMIN

  const [items, setItems] = useState<PastPaper[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [filters, setFilters] = useState({ search: '', courseCode: '', semester: '', year: '' })
  const [form, setForm] = useState({
    title: '',
    courseCode: '',
    courseName: '',
    semester: '',
    year: new Date().getFullYear().toString(),
    fileUrl: '',
    description: '',
  })

  const load = async () => {
    setLoading(true)
    try {
      const res = await pastPapersApi.getAll({
        page: 1,
        limit: 30,
        search: filters.search || undefined,
        courseCode: filters.courseCode || undefined,
        semester: filters.semester || undefined,
        year: filters.year ? Number(filters.year) : undefined,
      })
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
    if (!form.title.trim() || form.title.trim().length < 3) {
      dispatch(addToast({ type: 'error', message: 'Title must be at least 3 characters' }))
      return
    }
    if (!form.courseCode.trim() || !form.courseName.trim() || !form.semester.trim()) {
      dispatch(addToast({ type: 'error', message: 'Course code, name, and semester are required' }))
      return
    }
    const year = Number(form.year)
    if (!year || year < 2000 || year > 2100) {
      dispatch(addToast({ type: 'error', message: 'Enter a valid year between 2000 and 2100' }))
      return
    }
    if (!form.fileUrl.trim()) {
      dispatch(addToast({ type: 'error', message: 'File URL is required' }))
      return
    }

    setSubmitting(true)
    try {
      await pastPapersApi.create({
        title: form.title.trim(),
        courseCode: form.courseCode.trim(),
        courseName: form.courseName.trim(),
        semester: form.semester.trim(),
        year,
        fileUrl: form.fileUrl.trim(),
        description: form.description.trim() || undefined,
      })
      dispatch(
        addToast({
          type: 'success',
          message:
            user?.role === UserRole.ADMIN
              ? 'Past paper uploaded and approved'
              : 'Past paper uploaded — pending moderation',
        })
      )
      setShowForm(false)
      setForm({
        title: '',
        courseCode: '',
        courseName: '',
        semester: '',
        year: new Date().getFullYear().toString(),
        fileUrl: '',
        description: '',
      })
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDownload = async (paper: PastPaper) => {
    setDownloadingId(paper.id)
    try {
      const { blob, filename } = await pastPapersApi.download(paper.id)
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = filename
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setDownloadingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Past Papers</h1>
          <p className="text-[var(--text-secondary)]">Browse approved exam papers</p>
        </div>
        {canUpload && (
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'Upload paper'}
          </Button>
        )}
      </header>

      <section aria-label="Filters">
        <Card className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Input
              id="papers-search"
              label="Search"
              placeholder="Search..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />
            <Input
              id="papers-course-code"
              label="Course code"
              placeholder="Course code"
              value={filters.courseCode}
              onChange={(e) => setFilters((f) => ({ ...f, courseCode: e.target.value }))}
            />
            <Input
              id="papers-semester"
              label="Semester"
              placeholder="Semester"
              value={filters.semester}
              onChange={(e) => setFilters((f) => ({ ...f, semester: e.target.value }))}
            />
            <div className="flex items-end gap-2">
              <Input
                id="papers-year"
                label="Year"
                placeholder="Year"
                value={filters.year}
                onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
              />
              <Button type="button" onClick={load} variant="secondary">
                Filter
              </Button>
            </div>
          </div>
        </Card>
      </section>

      {showForm && canUpload && (
        <section aria-label="Upload past paper">
          <Card>
            <CardHeader>
              <CardTitle>Upload past paper</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4" noValidate>
                <Input
                  id="paper-title"
                  label="Title"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
                <Input
                  id="paper-course-code"
                  label="Course code"
                  required
                  value={form.courseCode}
                  onChange={(e) => setForm((f) => ({ ...f, courseCode: e.target.value }))}
                />
                <Input
                  id="paper-course-name"
                  label="Course name"
                  required
                  value={form.courseName}
                  onChange={(e) => setForm((f) => ({ ...f, courseName: e.target.value }))}
                />
                <Input
                  id="paper-semester"
                  label="Semester"
                  required
                  value={form.semester}
                  onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
                />
                <Input
                  id="paper-year"
                  label="Year"
                  type="number"
                  required
                  min={2000}
                  max={2100}
                  value={form.year}
                  onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                />
                <Input
                  id="paper-file-url"
                  label="File URL"
                  required
                  placeholder="https://..."
                  value={form.fileUrl}
                  onChange={(e) => setForm((f) => ({ ...f, fileUrl: e.target.value }))}
                />
                <div className="md:col-span-2">
                  <Textarea
                    id="paper-description"
                    label="Description"
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <Button type="submit" loading={submitting}>
                    Upload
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
          icon={BookOpen}
          title="No past papers found"
          description="Try adjusting filters or upload a new paper if you are faculty or an officer."
        />
      ) : (
        <section className="space-y-3" aria-label="Past papers list">
          {items.map((item) => {
            const isOwn = item.uploadedById === user?.id
            return (
              <article key={item.id}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold text-[var(--text-primary)]">{item.title}</h2>
                      <p className="text-sm text-[var(--text-secondary)] mt-1">
                        {item.courseCode} · {item.courseName}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Badge variant="info">{item.semester}</Badge>
                        <Badge>{item.year}</Badge>
                        {isOwn && item.moderationStatus && (
                          <Badge className={STATUS_COLORS[item.moderationStatus] || ''}>
                            {item.moderationStatus}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={downloadingId === item.id}
                      onClick={() => handleDownload(item)}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Download
                    </Button>
                  </div>
                </Card>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
