import { FormEvent, useEffect, useState } from 'react'
import { BookOpen, ExternalLink } from 'lucide-react'
import { pastPapersApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { UserRole } from '@/utils/constants'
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
  const canUpload = user?.role === UserRole.FACULTY || user?.role === UserRole.ADMIN

  const [items, setItems] = useState<PastPaper[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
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
    setSubmitting(true)
    try {
      await pastPapersApi.create({
        title: form.title,
        courseCode: form.courseCode,
        courseName: form.courseName,
        semester: form.semester,
        year: Number(form.year),
        fileUrl: form.fileUrl,
        description: form.description || undefined,
      })
      dispatch(addToast({ type: 'success', message: 'Past paper uploaded' }))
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Past Papers</h1>
          <p className="text-[var(--text-secondary)]">Browse and filter exam papers</p>
        </div>
        {canUpload && (
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'Upload paper'}
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <Input
            placeholder="Search..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
          <Input
            placeholder="Course code"
            value={filters.courseCode}
            onChange={(e) => setFilters((f) => ({ ...f, courseCode: e.target.value }))}
          />
          <Input
            placeholder="Semester"
            value={filters.semester}
            onChange={(e) => setFilters((f) => ({ ...f, semester: e.target.value }))}
          />
          <div className="flex gap-2">
            <Input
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

      {showForm && canUpload && (
        <Card>
          <CardHeader>
            <CardTitle>Upload past paper</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Title"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
              <Input
                label="Course code"
                required
                value={form.courseCode}
                onChange={(e) => setForm((f) => ({ ...f, courseCode: e.target.value }))}
              />
              <Input
                label="Course name"
                required
                value={form.courseName}
                onChange={(e) => setForm((f) => ({ ...f, courseName: e.target.value }))}
              />
              <Input
                label="Semester"
                required
                value={form.semester}
                onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
              />
              <Input
                label="Year"
                type="number"
                required
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
              />
              <Input
                label="File URL"
                required
                placeholder="https://..."
                value={form.fileUrl}
                onChange={(e) => setForm((f) => ({ ...f, fileUrl: e.target.value }))}
              />
              <div className="md:col-span-2">
                <Textarea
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
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No past papers found"
          description="Try adjusting filters or upload a new paper if you are faculty."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    {item.courseCode} · {item.courseName}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge variant="info">{item.semester}</Badge>
                    <Badge>{item.year}</Badge>
                  </div>
                </div>
                <a
                  href={item.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-brand-primary hover:underline"
                >
                  Open <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
