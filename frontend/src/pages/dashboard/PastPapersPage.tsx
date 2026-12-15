import { FormEvent, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import {
  BookOpen,
  Camera,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import { pastPapersApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { UserRole } from '@/utils/constants'
import { COURSES, OTHER_COURSE_VALUE } from '@/utils/courses'
import { compressImage, readFileAsDataUrl, saveBlob } from '@/utils/files'
import type { PastPaper } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { CameraCapture } from '@/components/ui/CameraCapture'

const MAX_PDF_BYTES = 4 * 1024 * 1024
const SEMESTERS = ['Spring', 'Fall', 'Summer']
const YEAR_NOW = new Date().getFullYear()

const MODERATION_LABEL: Record<string, { text: string; variant: 'warning' | 'success' | 'danger' | 'info' }> = {
  PENDING: { text: 'Under review', variant: 'warning' },
  AI_APPROVED: { text: 'Under review', variant: 'warning' },
  APPROVED: { text: 'Published', variant: 'success' },
  REJECTED: { text: 'Rejected', variant: 'danger' },
  SPAM: { text: 'Flagged', variant: 'danger' },
}

export function PastPapersPage() {
  const { user } = useAppSelector((s) => s.auth)
  const [filters, setFilters] = useState({ search: '', courseCode: '', semester: '', year: '' })
  const [applied, setApplied] = useState(filters)
  const [viewing, setViewing] = useState<PastPaper | null>(null)
  const [uploading, setUploading] = useState(false)

  const papers = useQuery({
    queryKey: ['past-papers', applied],
    queryFn: () =>
      pastPapersApi.getAll({
        page: 1,
        limit: 50,
        search: applied.search || undefined,
        courseCode: applied.courseCode || undefined,
        semester: applied.semester || undefined,
        year: applied.year ? Number(applied.year) : undefined,
      }),
  })

  const apply = (e?: FormEvent) => {
    e?.preventDefault()
    setApplied(filters)
  }

  const items = papers.data?.data ?? []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Past Papers</h1>
          <p className="text-[var(--text-secondary)]">Open a paper to read it, download it, or ask about a question.</p>
        </div>
        <Button onClick={() => setUploading(true)}>
          <Plus className="mr-2 h-4 w-4" /> Upload paper
        </Button>
      </header>

      <Card className="p-4">
        <form onSubmit={apply} className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <Input
            aria-label="Search"
            placeholder="Search title or course"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
          <Select
            aria-label="Course"
            value={filters.courseCode}
            onChange={(e) => setFilters((f) => ({ ...f, courseCode: e.target.value }))}
            options={[{ value: '', label: 'All courses' }, ...COURSES.map((c) => ({ value: c.code, label: c.code }))]}
          />
          <Select
            aria-label="Semester"
            value={filters.semester}
            onChange={(e) => setFilters((f) => ({ ...f, semester: e.target.value }))}
            options={[{ value: '', label: 'Any semester' }, ...SEMESTERS.map((s) => ({ value: s, label: s }))]}
          />
          <Select
            aria-label="Year"
            value={filters.year}
            onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
            options={[
              { value: '', label: 'Any year' },
              ...Array.from({ length: 10 }, (_, i) => String(YEAR_NOW - i)).map((y) => ({ value: y, label: y })),
            ]}
          />
          <Button type="submit" variant="secondary">
            <Search className="mr-1 h-4 w-4" /> Search
          </Button>
        </form>
      </Card>

      {papers.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={BookOpen} title="No past papers found" description="Try different filters, or upload one you have." />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2" aria-label="Past papers">
          {items.map((p) => {
            const mod = p.uploadedById === user?.id && p.moderationStatus ? MODERATION_LABEL[p.moderationStatus] : undefined
            return (
              <li key={p.id}>
                <Card className="flex h-full flex-col gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[var(--text-primary)]">{p.title}</p>
                      <p className="text-sm text-[var(--text-secondary)]">
                        {p.courseCode} · {p.courseName}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Badge variant="info">
                          {p.semester} {p.year}
                        </Badge>
                        {mod && <Badge variant={mod.variant}>{mod.text}</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="mt-auto flex gap-2">
                    <Button size="sm" onClick={() => setViewing(p)}>
                      <Eye className="mr-1 h-4 w-4" /> Open
                    </Button>
                    <DownloadButton paper={p} />
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      {viewing && <PaperViewer paper={viewing} onClose={() => setViewing(null)} />}
      <UploadPaperModal open={uploading} onClose={() => setUploading(false)} isAdmin={user?.role === UserRole.ADMIN} />
    </div>
  )
}

function DownloadButton({ paper, size = 'sm' }: { paper: PastPaper; size?: 'sm' | 'md' }) {
  const dispatch = useAppDispatch()
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      const { blob, filename } = await pastPapersApi.download(paper.id)
      saveBlob(blob, filename)
    } catch (e) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(e) }))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Button size={size} variant="secondary" loading={busy} onClick={run}>
      <Download className="mr-1 h-4 w-4" /> Download
    </Button>
  )
}

// ------------------------------------------------------------------ viewer

function PaperViewer({ paper, onClose }: { paper: PastPaper; onClose: () => void }) {
  const [file, setFile] = useState<{ url: string; type: string } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let url = ''
    let cancelled = false
    pastPapersApi
      .download(paper.id, true)
      .then(({ blob }) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setFile({ url, type: blob.type })
      })
      .catch((e) => !cancelled && setError(getErrorMessage(e)))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [paper.id])

  return (
    <Modal
      open
      onClose={onClose}
      title={paper.title}
      description={`${paper.courseCode} · ${paper.courseName} · ${paper.semester} ${paper.year}`}
      size="xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <DownloadButton paper={paper} />
          {file && (
            <Button size="sm" variant="secondary" onClick={() => window.open(file.url, '_blank', 'noopener')}>
              <ExternalLink className="mr-1 h-4 w-4" /> Open in new tab
            </Button>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]">
          {error ? (
            <p className="p-6 text-sm text-red-500">{error}</p>
          ) : !file ? (
            <div className="h-[60vh] animate-pulse" aria-label="Loading paper" />
          ) : file.type.startsWith('image/') ? (
            <img src={file.url} alt={paper.title} className="mx-auto max-h-[75vh] w-full object-contain" />
          ) : (
            <iframe title={paper.title} src={file.url} className="h-[75vh] w-full bg-white" />
          )}
        </div>

        {paper.description && <p className="text-sm text-[var(--text-secondary)]">{paper.description}</p>}

        <Comments paper={paper} />
      </div>
    </Modal>
  )
}

function Comments({ paper }: { paper: PastPaper }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [content, setContent] = useState('')
  const [questionRef, setQuestionRef] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const key = ['past-papers', paper.id, 'comments']
  const comments = useQuery({ queryKey: key, queryFn: () => pastPapersApi.getComments(paper.id) })
  const published = paper.moderationStatus === undefined || paper.moderationStatus === 'APPROVED'

  const add = useMutation({
    mutationFn: () =>
      pastPapersApi.addComment(paper.id, { content: content.trim(), ...(questionRef.trim() ? { questionRef: questionRef.trim() } : {}) }),
    onSuccess: () => {
      setContent('')
      setQuestionRef('')
      queryClient.invalidateQueries({ queryKey: key })
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })
  const remove = useMutation({
    mutationFn: (id: string) => pastPapersApi.deleteComment(paper.id, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (content.trim().length < 3) errs.content = 'Write at least 3 characters'
    if (content.trim().length > 1000) errs.content = 'Keep it under 1000 characters'
    if (questionRef.trim() && !/^[A-Za-z0-9 ().-]{1,20}$/.test(questionRef.trim())) errs.questionRef = 'e.g. Q3 or Q2(b)'
    setErrors(errs)
    if (!Object.keys(errs).length) add.mutate()
  }

  const list = comments.data ?? []

  return (
    <section className="space-y-3 border-t border-[var(--border-color)] pt-4" aria-label="Questions and comments">
      <h3 className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
        <MessageSquare className="h-4 w-4" /> Questions & comments
        <span className="text-sm font-normal text-[var(--text-tertiary)]">({list.length})</span>
      </h3>

      {comments.isLoading ? (
        <p className="text-sm text-[var(--text-tertiary)]">Loading…</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-[var(--text-tertiary)]">No questions yet. Stuck on a question? Ask below.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((c) => (
            <li key={c.id} className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary/15 text-sm font-semibold text-brand-primary">
                {c.author.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1 rounded-lg bg-[var(--bg-secondary)] px-3 py-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-[var(--text-primary)]">{c.author.name}</span>
                  {c.author.role && c.author.role !== 'STUDENT' && <Badge variant="info">{c.author.role === 'FACULTY' ? 'Faculty' : 'Staff'}</Badge>}
                  {c.questionRef && <Badge>{c.questionRef}</Badge>}
                  <span className="text-[var(--text-tertiary)]">{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
                  {c.canDelete && (
                    <button
                      type="button"
                      className="ml-auto text-[var(--text-tertiary)] hover:text-red-500"
                      aria-label="Delete comment"
                      onClick={() => remove.mutate(c.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1 whitespace-pre-line text-sm text-[var(--text-secondary)]">{c.content}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {published ? (
        <form onSubmit={submit} className="space-y-2" noValidate>
          <div className="grid gap-2 sm:grid-cols-[120px_1fr]">
            <Input
              aria-label="Question number"
              placeholder="Q no. (opt.)"
              value={questionRef}
              maxLength={20}
              onChange={(e) => setQuestionRef(e.target.value)}
              error={errors.questionRef}
            />
            <Textarea
              aria-label="Your question or comment"
              rows={2}
              placeholder="Ask about a question or share a hint…"
              value={content}
              maxLength={1000}
              onChange={(e) => setContent(e.target.value)}
              error={errors.content}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm" loading={add.isPending}>
              <Send className="mr-1 h-4 w-4" /> Post
            </Button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-[var(--text-tertiary)]">Comments open once this paper is published.</p>
      )}
    </section>
  )
}

// ------------------------------------------------------------------ upload

function UploadPaperModal({ open, onClose, isAdmin }: { open: boolean; onClose: () => void; isAdmin: boolean }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const blank = { title: '', course: '', courseCode: '', courseName: '', semester: '', year: String(YEAR_NOW), description: '' }
  const [form, setForm] = useState(blank)
  const [file, setFile] = useState<{ dataUrl: string; name: string; isPdf: boolean } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [camera, setCamera] = useState(false)

  const reset = () => {
    setForm(blank)
    setFile(null)
    setErrors({})
  }

  const create = useMutation({
    mutationFn: () =>
      pastPapersApi.create({
        title: form.title.trim(),
        courseCode: form.courseCode.trim(),
        courseName: form.courseName.trim(),
        semester: form.semester,
        year: Number(form.year),
        fileUrl: file!.dataUrl,
        description: form.description.trim() || undefined,
      }),
    onSuccess: () => {
      dispatch(
        addToast({
          type: 'success',
          message: isAdmin ? 'Paper published' : 'Uploaded. It will appear for everyone once it is approved.',
        })
      )
      queryClient.invalidateQueries({ queryKey: ['past-papers'] })
      reset()
      onClose()
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const pickCourse = (value: string) => {
    const c = COURSES.find((x) => x.code === value)
    setForm((f) => ({
      ...f,
      course: value,
      courseCode: c?.code ?? '',
      courseName: c?.name ?? '',
    }))
  }

  const pickFile = async (f?: File) => {
    if (!f) return
    try {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
        if (f.size > MAX_PDF_BYTES) throw new Error('PDF must be 4 MB or smaller')
        const dataUrl = await readFileAsDataUrl(f)
        setFile({ dataUrl: dataUrl.replace(/^data:[^;]*;/, 'data:application/pdf;'), name: f.name, isPdf: true })
      } else if (/^image\/(png|jpe?g|gif|webp)$/i.test(f.type)) {
        setFile({ dataUrl: await compressImage(f), name: f.name, isPdf: false })
      } else {
        throw new Error('Choose a photo (JPG, PNG, WEBP) or a PDF')
      }
      setErrors((e) => ({ ...e, file: '' }))
    } catch (err) {
      setErrors((e) => ({ ...e, file: (err as Error).message }))
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (form.title.trim().length < 3) errs.title = 'At least 3 characters, e.g. "Mid-term 2025"'
    if (!form.course) errs.course = 'Pick the course'
    if (form.course === OTHER_COURSE_VALUE) {
      if (!/^[A-Za-z]{2,5}[- ]?\d{2,4}[A-Za-z]?$/.test(form.courseCode.trim())) errs.courseCode = 'e.g. CS-301'
      if (form.courseName.trim().length < 3) errs.courseName = 'Enter the course name'
    }
    if (!form.semester) errs.semester = 'Pick the semester'
    const y = Number(form.year)
    if (!Number.isInteger(y) || y < 2000 || y > YEAR_NOW) errs.year = `Between 2000 and ${YEAR_NOW}`
    if (!file) errs.file = 'Take a photo or attach the paper'
    setErrors(errs)
    if (!Object.keys(errs).length) create.mutate()
  }

  return (
    <>
      <Modal
        open={open}
        onClose={() => {
          reset()
          onClose()
        }}
        title="Upload past paper"
        description="Photos are compressed automatically. Uploads are reviewed before they're published."
        size="lg"
      >
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2" noValidate>
          <Input label="Title" placeholder="Final exam 2025" value={form.title} maxLength={200} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={errors.title} />
          <Select
            label="Course"
            value={form.course}
            onChange={(e) => pickCourse(e.target.value)}
            error={errors.course}
            options={[
              { value: '', label: 'Select course' },
              ...COURSES.map((c) => ({ value: c.code, label: `${c.code} — ${c.name}` })),
              { value: OTHER_COURSE_VALUE, label: 'Other (type it)' },
            ]}
          />
          {form.course === OTHER_COURSE_VALUE && (
            <>
              <Input label="Course code" placeholder="CS-301" value={form.courseCode} maxLength={20} onChange={(e) => setForm((f) => ({ ...f, courseCode: e.target.value }))} error={errors.courseCode} />
              <Input label="Course name" value={form.courseName} maxLength={200} onChange={(e) => setForm((f) => ({ ...f, courseName: e.target.value }))} error={errors.courseName} />
            </>
          )}
          <Select
            label="Semester"
            value={form.semester}
            onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
            error={errors.semester}
            options={[{ value: '', label: 'Select semester' }, ...SEMESTERS.map((s) => ({ value: s, label: s }))]}
          />
          <Input label="Year" type="number" min={2000} max={YEAR_NOW} value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))} error={errors.year} />

          <div className="space-y-2 md:col-span-2">
            <p className="text-sm font-medium text-[var(--text-primary)]">Paper</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={() => setCamera(true)}>
                <Camera className="mr-1 h-4 w-4" /> Camera
              </Button>
              <label className="inline-flex cursor-pointer items-center rounded-md border border-[var(--border-color)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]">
                <ImageIcon className="mr-1 h-4 w-4" /> Gallery / Files
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                  className="sr-only"
                  onChange={(e) => {
                    void pickFile(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
            {errors.file && <p className="text-sm text-red-500">{errors.file}</p>}
            {file && (
              <div className="relative rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2">
                <button
                  type="button"
                  aria-label="Remove file"
                  className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white"
                  onClick={() => setFile(null)}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                {file.isPdf ? (
                  <p className="flex items-center gap-2 p-2 text-sm text-[var(--text-primary)]">
                    <FileText className="h-5 w-5" /> {file.name}
                  </p>
                ) : (
                  <img src={file.dataUrl} alt="Paper preview" className="mx-auto max-h-64 rounded object-contain" />
                )}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <Textarea label="Notes (optional)" rows={2} maxLength={1000} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-2 md:col-span-2">
            <Button type="button" variant="secondary" onClick={() => { reset(); onClose() }}>
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              Upload
            </Button>
          </div>
        </form>
      </Modal>

      <CameraCapture
        open={camera}
        onClose={() => setCamera(false)}
        title="Photograph the paper"
        onCapture={(dataUrl) => {
          setFile({ dataUrl, name: 'camera-photo.jpg', isPdf: false })
          setErrors((e) => ({ ...e, file: '' }))
        }}
      />
    </>
  )
}
