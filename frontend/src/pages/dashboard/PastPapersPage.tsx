import { FormEvent, useEffect, useRef, useState } from 'react'
import { BookOpen, Camera, Download, Eye, FileText, Image as ImageIcon } from 'lucide-react'
import { pastPapersApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { STATUS_COLORS, UserRole } from '@/utils/constants'
import { COURSES, OTHER_COURSE_VALUE } from '@/utils/courses'
import type { PastPaper } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

const MAX_FILE_BYTES = 4 * 1024 * 1024

const SEMESTER_OPTIONS = [
  { value: '', label: 'Select semester' },
  { value: 'Spring', label: 'Spring' },
  { value: 'Fall', label: 'Fall' },
  { value: 'Summer', label: 'Summer' },
]

const COURSE_OPTIONS = [
  { value: '', label: 'Select course' },
  ...COURSES.map((c) => ({
    value: c.code,
    label: `${c.code} — ${c.name}`,
  })),
  { value: OTHER_COURSE_VALUE, label: 'Other (enter manually)' },
]

function isImageUrl(url: string): boolean {
  if (/^data:image\//i.test(url)) return true
  if (/^https?:\/\//i.test(url)) {
    return /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(url)
  }
  return false
}

function isPdfUrl(url: string): boolean {
  if (/^data:application\/pdf/i.test(url)) return true
  if (/^https?:\/\//i.test(url)) {
    return /\.pdf(\?|$)/i.test(url)
  }
  return false
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export function PastPapersPage() {
  const dispatch = useAppDispatch()
  const { user } = useAppSelector((state) => state.auth)
  const canUpload =
    user?.role === UserRole.STUDENT ||
    user?.role === UserRole.FACULTY ||
    user?.role === UserRole.DEPARTMENT_OFFICER ||
    user?.role === UserRole.ADMIN

  const galleryInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)

  const [items, setItems] = useState<PastPaper[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [viewPaper, setViewPaper] = useState<PastPaper | null>(null)
  const [selectedCourse, setSelectedCourse] = useState('')
  const [fileName, setFileName] = useState('')
  const [fileMime, setFileMime] = useState('')
  const [filters, setFilters] = useState({ search: '', courseCode: '', semester: '', year: '' })
  const [form, setForm] = useState({
    title: '',
    courseCode: '',
    courseName: '',
    semester: '',
    year: new Date().getFullYear().toString(),
    fileDataUrl: '',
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

  const resetForm = () => {
    setSelectedCourse('')
    setFileName('')
    setFileMime('')
    setForm({
      title: '',
      courseCode: '',
      courseName: '',
      semester: '',
      year: new Date().getFullYear().toString(),
      fileDataUrl: '',
      description: '',
    })
  }

  const handleCourseChange = (value: string) => {
    setSelectedCourse(value)
    if (!value) {
      setForm((f) => ({ ...f, courseCode: '', courseName: '' }))
      return
    }
    if (value === OTHER_COURSE_VALUE) {
      setForm((f) => ({ ...f, courseCode: '', courseName: '' }))
      return
    }
    const course = COURSES.find((c) => c.code === value)
    if (course) {
      setForm((f) => ({ ...f, courseCode: course.code, courseName: course.name }))
    }
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      dispatch(addToast({ type: 'error', message: 'File must be 4MB or smaller' }))
      return
    }
    const allowed =
      file.type.startsWith('image/') ||
      file.type === 'application/pdf' ||
      /\.pdf$/i.test(file.name)
    if (!allowed) {
      dispatch(addToast({ type: 'error', message: 'Please select an image or PDF' }))
      return
    }
    try {
      const dataUrl = await readFileAsDataUrl(file)
      setForm((f) => ({ ...f, fileDataUrl: dataUrl }))
      setFileName(file.name)
      setFileMime(file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : 'image/*'))
    } catch {
      dispatch(addToast({ type: 'error', message: 'Could not read the selected file' }))
    }
  }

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
    if (!form.fileDataUrl) {
      dispatch(addToast({ type: 'error', message: 'Please attach a photo or PDF before submitting' }))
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
        fileUrl: form.fileDataUrl,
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
      resetForm()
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
      if (paper.fileUrl?.startsWith('data:')) {
        const anchor = document.createElement('a')
        anchor.href = paper.fileUrl
        const ext = isPdfUrl(paper.fileUrl)
          ? 'pdf'
          : isImageUrl(paper.fileUrl)
            ? 'jpg'
            : 'bin'
        anchor.download = `${paper.courseCode}-${paper.title}.${ext}`.replace(/\s+/g, '-')
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        return
      }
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

  const previewIsImage =
    form.fileDataUrl &&
    (fileMime.startsWith('image/') || isImageUrl(form.fileDataUrl))
  const previewIsPdf =
    form.fileDataUrl &&
    (fileMime === 'application/pdf' || isPdfUrl(form.fileDataUrl))

  const viewUrl = viewPaper?.fileUrl || ''

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Past Papers</h1>
          <p className="text-[var(--text-secondary)]">Browse approved exam papers</p>
        </div>
        {canUpload && (
          <Button
            onClick={() => {
              setShowForm((v) => !v)
              if (showForm) resetForm()
            }}
          >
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
              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
                noValidate
              >
                <Input
                  id="paper-title"
                  label="Title"
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
                <Select
                  id="paper-course"
                  label="Course"
                  required
                  options={COURSE_OPTIONS}
                  value={selectedCourse}
                  onChange={(e) => handleCourseChange(e.target.value)}
                />
                {selectedCourse === OTHER_COURSE_VALUE && (
                  <>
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
                  </>
                )}
                <Select
                  id="paper-semester"
                  label="Semester"
                  required
                  options={SEMESTER_OPTIONS}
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

                <div className="md:col-span-2 space-y-3">
                  <p className="block text-sm font-medium text-[var(--text-primary)]">
                    Paper media <span className="text-red-500">*</span>
                  </p>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Capture with camera or pick an image/PDF from gallery (max 4MB).
                  </p>
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(e) => {
                      void handleFile(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    capture="environment"
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(e) => {
                      void handleFile(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => galleryInputRef.current?.click()}
                    >
                      <ImageIcon className="w-4 h-4 mr-1" />
                      Gallery / Files
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <Camera className="w-4 h-4 mr-1" />
                      Camera
                    </Button>
                  </div>
                  {form.fileDataUrl && (
                    <div className="rounded-lg border border-[var(--border-color)] p-3 bg-[var(--bg-secondary)]">
                      {previewIsImage ? (
                        <img
                          src={form.fileDataUrl}
                          alt="Selected paper preview"
                          className="max-h-64 rounded-md object-contain mx-auto"
                        />
                      ) : previewIsPdf ? (
                        <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
                          <FileText className="w-5 h-5 shrink-0" />
                          <span>{fileName || 'PDF selected'}</span>
                        </div>
                      ) : (
                        <p className="text-sm text-[var(--text-secondary)]">
                          {fileName || 'File selected'}
                        </p>
                      )}
                    </div>
                  )}
                </div>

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
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setViewPaper(item)}
                        disabled={!item.fileUrl}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Open
                      </Button>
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
                  </div>
                </Card>
              </article>
            )
          })}
        </section>
      )}

      <Modal
        open={!!viewPaper}
        onClose={() => setViewPaper(null)}
        title={viewPaper?.title || 'Past paper'}
        description={
          viewPaper
            ? `${viewPaper.courseCode} · ${viewPaper.courseName} · ${viewPaper.semester} ${viewPaper.year}`
            : undefined
        }
        size="xl"
      >
        {viewPaper && (
          <div className="space-y-4">
            {!viewUrl ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No file is attached to this paper. Use Download to generate a summary PDF if
                available.
              </p>
            ) : isImageUrl(viewUrl) ? (
              <img
                src={viewUrl}
                alt={viewPaper.title}
                className="w-full max-h-[70vh] object-contain rounded-md"
              />
            ) : isPdfUrl(viewUrl) ? (
              <div className="space-y-3">
                <iframe
                  title={viewPaper.title}
                  src={viewUrl}
                  className="w-full h-[70vh] rounded-md border border-[var(--border-color)] bg-white"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => window.open(viewUrl, '_blank', 'noopener,noreferrer')}
                >
                  Open in new tab
                </Button>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-[var(--text-secondary)]">
                <p>
                  This file type cannot be previewed in the portal. Download it or open the link
                  in a new tab.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => window.open(viewUrl, '_blank', 'noopener,noreferrer')}
                  >
                    Open link
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={downloadingId === viewPaper.id}
                    onClick={() => handleDownload(viewPaper)}
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
