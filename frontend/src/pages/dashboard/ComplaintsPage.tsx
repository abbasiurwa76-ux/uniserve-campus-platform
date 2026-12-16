import { FormEvent, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRightLeft,
  Brain,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  Star,
  UserCheck,
} from 'lucide-react'
import {
  aiApi,
  complaintWorkflowApi,
  complaintsApi,
  departmentsApi,
  getErrorMessage,
  usersApi,
} from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { useDebounce } from '@/hooks/useDebounce'
import { ComplaintStatus, Priority, PRIORITY_COLORS, STATUS_COLORS, UserRole } from '@/utils/constants'
import { formatDateTime, formatEnumValue, formatFileSize, formatRelative } from '@/utils/format'
import type { Complaint } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { FileDropzone } from '@/components/ui/FileDropzone'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

// Mirrors backend COMPLAINT_STATUS_TRANSITIONS. ASSIGNED is set by the assign
// action and REOPENED by the submitter, so staff never pick them directly.
const STAFF_TRANSITIONS: Record<string, ComplaintStatus[]> = {
  SUBMITTED: [ComplaintStatus.REJECTED],
  ASSIGNED: [ComplaintStatus.IN_PROGRESS, ComplaintStatus.REJECTED],
  IN_PROGRESS: [ComplaintStatus.RESOLVED],
  RESOLVED: [ComplaintStatus.CLOSED],
  REOPENED: [ComplaintStatus.IN_PROGRESS],
}
const ASSIGNABLE = ['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED']

const statusOptions = [
  { value: '', label: 'All statuses' },
  ...Object.values(ComplaintStatus).map((s) => ({ value: s, label: formatEnumValue(s) })),
]
const priorityOptions = [
  { value: '', label: 'All priorities' },
  ...Object.values(Priority).map((p) => ({ value: p, label: formatEnumValue(p) })),
]
const sortOptions = [
  { value: 'createdAt:DESC', label: 'Newest first' },
  { value: 'createdAt:ASC', label: 'Oldest first' },
  { value: 'updatedAt:DESC', label: 'Recently updated' },
  { value: 'priority:DESC', label: 'Priority' },
]

const LIMITS = { title: [5, 200], description: [20, 5000], location: 200 } as const

export function ComplaintsPage() {
  const user = useAppSelector((s) => s.auth.user)
  const isStaff = user?.role === UserRole.ADMIN || user?.role === UserRole.DEPARTMENT_OFFICER
  const isAdmin = user?.role === UserRole.ADMIN
  const [params, setParams] = useSearchParams()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState(params.get('status') ?? '')
  const [priority, setPriority] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [unrouted, setUnrouted] = useState(params.get('unrouted') === 'true')
  const [sort, setSort] = useState('createdAt:DESC')
  const [showCreate, setShowCreate] = useState(false)
  const [openId, setOpenId] = useState<string | null>(params.get('id'))
  const debouncedSearch = useDebounce(search, 350)

  useEffect(() => setPage(1), [debouncedSearch, status, priority, departmentId, unrouted, sort])

  const [sortBy, sortOrder] = sort.split(':') as ['createdAt', 'ASC' | 'DESC']
  const listQuery = useQuery({
    queryKey: ['complaints', page, debouncedSearch, status, priority, departmentId, unrouted, sort],
    queryFn: () =>
      complaintWorkflowApi.list({
        page,
        limit: 10,
        search: debouncedSearch.trim() || undefined,
        status: status || undefined,
        priority: priority || undefined,
        departmentId: departmentId || undefined,
        unrouted: unrouted || undefined,
        sortBy,
        sortOrder,
      }),
    placeholderData: (prev) => prev,
  })

  const departments = useQuery({
    queryKey: ['departments'],
    queryFn: departmentsApi.getAll,
    enabled: isStaff,
    staleTime: 5 * 60_000,
  })

  const openComplaint = (id: string | null) => {
    setOpenId(id)
    const next = new URLSearchParams(params)
    if (id) next.set('id', id)
    else next.delete('id')
    setParams(next, { replace: true })
  }

  const items = listQuery.data?.data ?? []
  const meta = listQuery.data?.meta

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            {isAdmin ? 'All complaints' : isStaff ? 'Department complaints' : 'My complaints'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {isStaff
              ? 'Triage, assign and resolve complaints routed to your department by the AI classifier.'
              : 'Report a campus issue. Our AI routes it to the right department automatically.'}
          </p>
        </div>
        {!isAdmin && (
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New complaint
          </Button>
        )}
      </header>

      <Card className="p-4">
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]" />
              <Input
                aria-label="Search complaints"
                placeholder="Search title or description"
                value={search}
                maxLength={100}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select aria-label="Status" options={statusOptions} value={status} onChange={(e) => setStatus(e.target.value)} />
            <Select aria-label="Priority" options={priorityOptions} value={priority} onChange={(e) => setPriority(e.target.value)} />
            <Select aria-label="Sort" options={sortOptions} value={sort} onChange={(e) => setSort(e.target.value)} />
          </div>
          {isAdmin && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Select
                aria-label="Department"
                className="max-w-xs"
                options={[
                  { value: '', label: 'All departments' },
                  ...(departments.data ?? []).map((d) => ({ value: d.id, label: d.name })),
                ]}
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value)
                  if (e.target.value) setUnrouted(false)
                }}
              />
              <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={unrouted}
                  onChange={(e) => {
                    setUnrouted(e.target.checked)
                    if (e.target.checked) setDepartmentId('')
                  }}
                />
                Needs manual routing (low AI confidence)
              </label>
            </div>
          )}
        </CardContent>
      </Card>

      {listQuery.isLoading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : listQuery.isError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Could not load complaints"
          description={getErrorMessage(listQuery.error)}
          action={{ label: 'Retry', onClick: () => listQuery.refetch() }}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No complaints found"
          description={
            search || status || priority
              ? 'Try clearing the filters.'
              : 'Nothing here yet. Submit a complaint and it will be routed automatically.'
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((c) => (
            <ComplaintRow key={c.id} complaint={c} showSubmitter={isStaff} onOpen={() => openComplaint(c.id)} />
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-[var(--text-secondary)]">
          <span>
            Page {meta.page} of {meta.totalPages} · {meta.total} complaints
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      <CreateComplaintModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={(id) => openComplaint(id)} />
      {openId && <ComplaintDetailModal id={openId} onClose={() => openComplaint(null)} />}
    </div>
  )
}

// ====================================================================== row

function ComplaintRow({
  complaint: c,
  showSubmitter,
  onOpen,
}: {
  complaint: Complaint
  showSubmitter: boolean
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="w-full text-left rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-4 hover:border-brand-primary/60 hover:shadow-sm transition"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-[var(--text-primary)] truncate">{c.title}</h3>
            {c.isOverdue && (
              <Badge variant="danger" className="gap-1">
                <Clock className="w-3 h-3" /> Overdue
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)] line-clamp-2">{c.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-tertiary)]">
            <span>{c.department?.name ?? 'Awaiting routing'}</span>
            {c.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {c.location}
              </span>
            )}
            {showSubmitter && c.submittedBy && <span>By {c.submittedBy.name}</span>}
            {c.assignedTo && <span>Officer: {c.assignedTo.name}</span>}
            <span>{formatRelative(c.createdAt)}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={cn('rounded-full px-3 py-1 text-xs font-medium', STATUS_COLORS[c.status])}>
            {formatEnumValue(c.status)}
          </span>
          <span className={cn('rounded-full px-3 py-1 text-xs font-medium', PRIORITY_COLORS[c.priority])}>
            {formatEnumValue(c.priority)}
          </span>
        </div>
      </div>
    </button>
  )
}

// ====================================================================== create

function CreateComplaintModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (id: string) => void
}) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ title: '', description: '', location: '', priority: '' })
  const [files, setFiles] = useState<File[]>([])
  const [touched, setTouched] = useState(false)

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    const t = form.title.trim()
    const d = form.description.trim()
    if (t.length < LIMITS.title[0]) e.title = `Title must be at least ${LIMITS.title[0]} characters`
    else if (t.length > LIMITS.title[1]) e.title = `Title must be at most ${LIMITS.title[1]} characters`
    if (d.length < LIMITS.description[0]) e.description = `Describe the issue in at least ${LIMITS.description[0]} characters`
    else if (d.length > LIMITS.description[1]) e.description = 'Description is too long'
    if (form.location.trim().length > LIMITS.location) e.location = 'Location is too long'
    return e
  }, [form])

  // Live AI preview of the department the complaint will be routed to.
  const debouncedText = useDebounce(`${form.title}\n${form.description}`, 600)
  const [debTitle, debDesc] = debouncedText.split('\n')
  const canPreview = (debTitle?.trim().length ?? 0) >= 3 && (debDesc?.trim().length ?? 0) >= 10
  const preview = useQuery({
    queryKey: ['ai-preview', debTitle, debDesc],
    queryFn: () => aiApi.classify({ title: debTitle.trim(), description: debDesc.trim() }),
    enabled: open && canPreview,
    staleTime: 60_000,
    retry: false,
  })
  const ai = preview.data as
    | { available?: boolean; department?: string; confidence?: number; priority?: Priority; needsManualReview?: boolean }
    | undefined

  const mutation = useMutation({
    mutationFn: () =>
      complaintsApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim() || undefined,
        priority: (form.priority || undefined) as Priority | undefined,
        files,
      }),
    onSuccess: (created) => {
      dispatch(
        addToast({
          type: 'success',
          message: created.department
            ? `Complaint routed to ${created.department.name}`
            : 'Complaint submitted. An administrator will route it shortly.',
        })
      )
      queryClient.invalidateQueries({ queryKey: ['complaints'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setForm({ title: '', description: '', location: '', priority: '' })
      setFiles([])
      setTouched(false)
      onClose()
      onCreated(created.id)
    },
    onError: (err) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (Object.keys(errors).length) return
    mutation.mutate()
  }

  return (
    <Modal open={open} onClose={onClose} title="New complaint" description="Describe the problem clearly. Attach photos if they help." size="md">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input
          label="Title"
          value={form.title}
          maxLength={LIMITS.title[1]}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          error={touched ? errors.title : undefined}
          placeholder="e.g. WiFi not working in Lab 3"
          required
        />
        <Textarea
          label="Description"
          rows={5}
          value={form.description}
          maxLength={LIMITS.description[1]}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          error={touched ? errors.description : undefined}
          helperText={`${form.description.trim().length}/${LIMITS.description[1]} characters (min ${LIMITS.description[0]})`}
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Location (optional)"
            value={form.location}
            maxLength={LIMITS.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            error={touched ? errors.location : undefined}
            placeholder="Block B, Room 204"
          />
          <Select
            label="Priority (optional)"
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            options={[{ value: '', label: 'Let AI decide' }, ...Object.values(Priority).map((p) => ({ value: p, label: formatEnumValue(p) }))]}
          />
        </div>

        <div className="rounded-lg border border-dashed border-[var(--border-color)] p-3 text-sm" aria-live="polite">
          <div className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
            <Brain className="w-4 h-4 text-brand-primary" /> AI routing preview
          </div>
          {!canPreview ? (
            <p className="mt-1 text-[var(--text-tertiary)]">Start typing a title and description to see where this will go.</p>
          ) : preview.isFetching ? (
            <p className="mt-1 text-[var(--text-tertiary)]">Analysing…</p>
          ) : ai?.available && ai.department ? (
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={ai.needsManualReview ? 'warning' : 'success'}>{ai.department}</Badge>
                <span className="text-[var(--text-secondary)]">{Math.round((ai.confidence ?? 0) * 100)}% confident</span>
                {ai.priority && (
                  <span className={cn('rounded-full px-2 py-0.5 text-xs', PRIORITY_COLORS[ai.priority])}>
                    Suggested {formatEnumValue(ai.priority)}
                  </span>
                )}
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-tertiary)]">
                <div
                  className={cn('h-1.5 rounded-full', ai.needsManualReview ? 'bg-amber-500' : 'bg-green-500')}
                  style={{ width: `${Math.round((ai.confidence ?? 0) * 100)}%` }}
                />
              </div>
              {ai.needsManualReview && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Confidence is low, so an administrator will confirm the department.
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1 text-[var(--text-tertiary)]">Preview unavailable. Your complaint will still be routed.</p>
          )}
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-[var(--text-primary)]">Attachments (optional)</p>
          <FileDropzone
            files={files}
            onChange={setFiles}
            maxFiles={5}
            maxSize={5 * 1024 * 1024}
            accept={{ 'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp'], 'application/pdf': ['.pdf'] }}
          />
          <p className="mt-1 text-xs text-[var(--text-tertiary)]">Up to 5 images or PDFs, 5 MB each.</p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            <Send className="w-4 h-4 mr-2" />
            Submit
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ====================================================================== detail

function ComplaintDetailModal({ id, onClose }: { id: string; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const user = useAppSelector((s) => s.auth.user)
  const isStaff = user?.role === UserRole.ADMIN || user?.role === UserRole.DEPARTMENT_OFFICER
  const isAdmin = user?.role === UserRole.ADMIN

  const query = useQuery({ queryKey: ['complaint', id], queryFn: () => complaintWorkflowApi.get(id), retry: false })
  const c = query.data
  const isOwner = !!c && c.submittedById === user?.id

  const refresh = (message: string) => {
    dispatch(addToast({ type: 'success', message }))
    queryClient.invalidateQueries({ queryKey: ['complaint', id] })
    queryClient.invalidateQueries({ queryKey: ['complaints'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }
  const onError = (err: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) }))

  return (
    <Modal open onClose={onClose} title={c?.title ?? 'Complaint'} size="lg">
      {query.isLoading ? (
        <SkeletonCard />
      ) : query.isError || !c ? (
        <EmptyState icon={AlertTriangle} title="Complaint not available" description={getErrorMessage(query.error)} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-5 lg:col-span-3">
            <div className="flex flex-wrap gap-2">
              <span className={cn('rounded-full px-3 py-1 text-xs font-medium', STATUS_COLORS[c.status])}>{formatEnumValue(c.status)}</span>
              <span className={cn('rounded-full px-3 py-1 text-xs font-medium', PRIORITY_COLORS[c.priority])}>
                {formatEnumValue(c.priority)} priority
              </span>
              {c.isOverdue && <Badge variant="danger">Overdue</Badge>}
            </div>
            <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{c.description}</p>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Info label="Department" value={c.department?.name ?? 'Awaiting routing'} />
              <Info label="Assigned officer" value={c.assignedTo?.name ?? 'Not yet assigned'} />
              {isStaff && <Info label="Submitted by" value={c.submittedBy?.name ?? '-'} />}
              <Info label="Location" value={c.location || '-'} />
              <Info label="Submitted" value={formatDateTime(c.createdAt)} />
              {c.dueDate && <Info label="Due" value={formatDateTime(c.dueDate)} />}
            </dl>

            {c.predictedDepartment && (
              <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-sm">
                <p className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                  <Brain className="w-4 h-4 text-brand-primary" /> AI classification
                </p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  Predicted <strong>{c.predictedDepartment}</strong>
                  {c.aiConfidence != null && <> with {Math.round(Number(c.aiConfidence) * 100)}% confidence</>}
                  {!c.departmentId && ' (below the routing threshold, waiting for manual routing)'}
                </p>
              </div>
            )}

            {!!c.attachments?.length && (
              <div>
                <h4 className="mb-2 text-sm font-semibold text-[var(--text-primary)]">Attachments</h4>
                <ul className="space-y-1">
                  {c.attachments.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 text-sm text-brand-primary hover:underline"
                        onClick={() => complaintWorkflowApi.downloadAttachment(c.id, a.id, a.fileName).catch(onError)}
                      >
                        <Download className="w-4 h-4" /> {a.fileName}
                        <span className="text-[var(--text-tertiary)]">({formatFileSize(a.fileSize)})</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {c.studentRating != null && (
              <div className="rounded-lg bg-green-50 p-3 text-sm dark:bg-green-900/20">
                <p className="font-medium text-[var(--text-primary)]">Rated {c.studentRating}/5 by the submitter</p>
                {c.studentFeedback && <p className="text-[var(--text-secondary)]">“{c.studentFeedback}”</p>}
              </div>
            )}

            <Comments complaint={c} isStaff={isStaff} onError={onError} onPosted={() => queryClient.invalidateQueries({ queryKey: ['complaint', id] })} />
          </div>

          <div className="space-y-5 lg:col-span-2">
            {isStaff && <StaffActions complaint={c} isAdmin={isAdmin} onDone={refresh} onError={onError} />}
            {isOwner && <OwnerActions complaint={c} onDone={refresh} onError={onError} />}

            <div>
              <h4 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">History</h4>
              <ol className="relative space-y-4 border-l border-[var(--border-color)] pl-4">
                {(c.statusHistory ?? []).map((h) => (
                  <li key={h.id} className="text-sm">
                    <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-brand-primary" />
                    <p className="font-medium text-[var(--text-primary)]">
                      {h.oldStatus === h.newStatus ? formatEnumValue(h.newStatus) : `${formatEnumValue(h.oldStatus)} → ${formatEnumValue(h.newStatus)}`}
                    </p>
                    {h.notes && <p className="text-[var(--text-secondary)]">{h.notes}</p>}
                    <p className="text-xs text-[var(--text-tertiary)]">
                      {h.changedBy?.name ?? 'System'} · {formatDateTime(h.changedAt)}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-[var(--text-tertiary)]">{label}</dt>
      <dd className="text-[var(--text-primary)]">{value}</dd>
    </div>
  )
}

function Comments({
  complaint,
  isStaff,
  onError,
  onPosted,
}: {
  complaint: Complaint
  isStaff: boolean
  onError: (e: unknown) => void
  onPosted: () => void
}) {
  const [content, setContent] = useState('')
  const [internal, setInternal] = useState(false)
  const closed = complaint.status === ComplaintStatus.CLOSED
  const mutation = useMutation({
    mutationFn: () => complaintWorkflowApi.addComment(complaint.id, content.trim(), isStaff && internal),
    onSuccess: () => {
      setContent('')
      setInternal(false)
      onPosted()
    },
    onError,
  })
  const tooShort = content.trim().length < 2

  return (
    <div>
      <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
        <MessageSquare className="w-4 h-4" /> Conversation
      </h4>
      <div className="space-y-3">
        {(complaint.comments ?? []).length === 0 && <p className="text-sm text-[var(--text-tertiary)]">No messages yet.</p>}
        {(complaint.comments ?? []).map((m) => (
          <div
            key={m.id}
            className={cn(
              'rounded-lg p-3 text-sm',
              m.isInternal ? 'border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/20' : 'bg-[var(--bg-secondary)]'
            )}
          >
            <div className="mb-1 flex items-center justify-between gap-2 text-xs text-[var(--text-tertiary)]">
              <span className="font-medium text-[var(--text-primary)]">
                {m.user?.name ?? 'User'}
                {m.isInternal && (
                  <span className="ml-2 inline-flex items-center gap-1 text-amber-600">
                    <Lock className="w-3 h-3" /> internal
                  </span>
                )}
              </span>
              <span>{formatRelative(m.createdAt)}</span>
            </div>
            <p className="whitespace-pre-wrap text-[var(--text-secondary)]">{m.content}</p>
          </div>
        ))}
      </div>
      {!closed && (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!tooShort) mutation.mutate()
          }}
        >
          <Textarea
            aria-label="Write a message"
            rows={2}
            maxLength={2000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={isStaff ? 'Reply to the submitter or add an internal note' : 'Add more details or ask for an update'}
          />
          <div className="flex items-center justify-between">
            {isStaff ? (
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
                Internal note (hidden from the submitter)
              </label>
            ) : (
              <span />
            )}
            <Button type="submit" size="sm" disabled={tooShort} loading={mutation.isPending}>
              Send
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

function StaffActions({
  complaint: c,
  isAdmin,
  onDone,
  onError,
}: {
  complaint: Complaint
  isAdmin: boolean
  onDone: (msg: string) => void
  onError: (e: unknown) => void
}) {
  const [nextStatus, setNextStatus] = useState('')
  const [notes, setNotes] = useState('')
  const [officerId, setOfficerId] = useState('')
  const [routeTo, setRouteTo] = useState('')

  const options = STAFF_TRANSITIONS[c.status] ?? []
  const canAssign = ASSIGNABLE.includes(c.status) && !!c.departmentId

  const staff = useQuery({
    queryKey: ['staff', c.departmentId],
    queryFn: () => usersApi.getStaff(c.departmentId ?? undefined),
    enabled: canAssign,
  })
  const departments = useQuery({ queryKey: ['departments'], queryFn: departmentsApi.getAll, staleTime: 5 * 60_000 })

  const statusMutation = useMutation({
    mutationFn: () => complaintWorkflowApi.updateStatus(c.id, nextStatus, notes.trim() || undefined),
    onSuccess: () => {
      onDone(`Status changed to ${formatEnumValue(nextStatus)}`)
      setNextStatus('')
      setNotes('')
    },
    onError,
  })
  const assignMutation = useMutation({
    mutationFn: () => complaintWorkflowApi.assign(c.id, officerId),
    onSuccess: () => {
      onDone('Officer assigned')
      setOfficerId('')
    },
    onError,
  })
  const routeMutation = useMutation({
    mutationFn: () => complaintWorkflowApi.route(c.id, routeTo),
    onSuccess: () => {
      onDone('Complaint routed')
      setRouteTo('')
    },
    onError,
  })

  const needsNotes = nextStatus === ComplaintStatus.REJECTED
  const routeOptions = (departments.data ?? []).filter((d) => d.id !== c.departmentId && d.isActive !== false)

  return (
    <div className="space-y-4 rounded-xl border border-[var(--border-color)] p-4">
      <h4 className="text-sm font-semibold text-[var(--text-primary)]">Department actions</h4>

      {!c.departmentId && !isAdmin && <p className="text-sm text-[var(--text-tertiary)]">Waiting for an administrator to route this complaint.</p>}

      {canAssign && (
        <div className="space-y-2">
          <Select
            label="Assign officer"
            value={officerId}
            onChange={(e) => setOfficerId(e.target.value)}
            options={[
              { value: '', label: staff.isLoading ? 'Loading…' : 'Choose an officer' },
              ...(staff.data ?? [])
                .filter((o) => o.id !== c.assignedToId && (!c.departmentId || o.departmentId === c.departmentId))
                .map((o) => ({ value: o.id, label: o.name })),
            ]}
          />
          <Button size="sm" variant="secondary" disabled={!officerId} loading={assignMutation.isPending} onClick={() => assignMutation.mutate()}>
            <UserCheck className="w-4 h-4 mr-2" /> Assign
          </Button>
        </div>
      )}

      {options.length > 0 && c.departmentId && (
        <div className="space-y-2">
          <Select
            label="Update status"
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value)}
            options={[{ value: '', label: 'Choose next status' }, ...options.map((s) => ({ value: s, label: formatEnumValue(s) }))]}
          />
          {nextStatus && (
            <Textarea
              rows={2}
              maxLength={1000}
              label={needsNotes ? 'Reason (required)' : 'Note to submitter (optional)'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              error={needsNotes && notes.trim().length < 3 ? 'Please give a reason' : undefined}
            />
          )}
          <Button
            size="sm"
            disabled={!nextStatus || (needsNotes && notes.trim().length < 3)}
            loading={statusMutation.isPending}
            onClick={() => statusMutation.mutate()}
          >
            Update
          </Button>
        </div>
      )}

      {ASSIGNABLE.includes(c.status) && (
        <div className="space-y-2">
          <Select
            label={c.departmentId ? 'Forward to another department' : 'Route to department'}
            value={routeTo}
            onChange={(e) => setRouteTo(e.target.value)}
            options={[{ value: '', label: 'Choose department' }, ...routeOptions.map((d) => ({ value: d.id, label: d.name }))]}
          />
          <Button size="sm" variant="secondary" disabled={!routeTo} loading={routeMutation.isPending} onClick={() => routeMutation.mutate()}>
            <ArrowRightLeft className="w-4 h-4 mr-2" /> {c.departmentId ? 'Forward' : 'Route'}
          </Button>
        </div>
      )}
    </div>
  )
}

function OwnerActions({
  complaint: c,
  onDone,
  onError,
}: {
  complaint: Complaint
  onDone: (msg: string) => void
  onError: (e: unknown) => void
}) {
  const [rating, setRating] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [reason, setReason] = useState('')
  const [showReopen, setShowReopen] = useState(false)

  const feedbackMutation = useMutation({
    mutationFn: () => complaintWorkflowApi.feedback(c.id, rating, feedback.trim() || undefined),
    onSuccess: () => onDone('Thanks for your feedback. Complaint closed.'),
    onError,
  })
  const reopenMutation = useMutation({
    mutationFn: () => complaintWorkflowApi.reopen(c.id, reason.trim()),
    onSuccess: () => {
      onDone('Complaint reopened')
      setShowReopen(false)
    },
    onError,
  })

  const canRate = c.status === ComplaintStatus.RESOLVED
  const canReopen = (c.status === ComplaintStatus.RESOLVED || c.status === ComplaintStatus.REJECTED) && c.reopenCount < 1
  if (!canRate && !canReopen) return null

  return (
    <div className="space-y-4 rounded-xl border border-[var(--border-color)] p-4">
      {canRate && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-[var(--text-primary)]">Was this resolved?</h4>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                onClick={() => setRating(n)}
                className="p-0.5"
              >
                <Star className={cn('w-6 h-6', n <= rating ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-tertiary)]')} />
              </button>
            ))}
          </div>
          <Textarea rows={2} maxLength={1000} placeholder="Optional feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          <Button size="sm" variant="success" disabled={rating < 1} loading={feedbackMutation.isPending} onClick={() => feedbackMutation.mutate()}>
            Confirm & close
          </Button>
        </div>
      )}
      {canReopen &&
        (showReopen ? (
          <div className="space-y-2">
            <Textarea
              label="Why are you reopening it?"
              rows={2}
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              error={reason && reason.trim().length < 10 ? 'At least 10 characters' : undefined}
            />
            <div className="flex gap-2">
              <Button size="sm" variant="danger" disabled={reason.trim().length < 10} loading={reopenMutation.isPending} onClick={() => reopenMutation.mutate()}>
                Reopen
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowReopen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setShowReopen(true)}>
            <RotateCcw className="w-4 h-4 mr-2" /> Not fixed? Reopen (once)
          </Button>
        ))}
    </div>
  )
}
