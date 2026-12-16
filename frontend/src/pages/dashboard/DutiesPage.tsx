import { FormEvent, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, formatDistanceToNow, isPast } from 'date-fns'
import { AlertTriangle, CalendarClock, Check, ClipboardList, Play, Plus, UserRound, X } from 'lucide-react'
import { dutiesApi, getErrorMessage } from '@/api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { UserRole } from '@/utils/constants'
import type { DutyStatus, OfficerDuty } from '@/types'
import { Priority } from '@/utils/constants'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

const STATUS: Record<DutyStatus, { text: string; variant: 'warning' | 'info' | 'success' | 'default' }> = {
  ASSIGNED: { text: 'To do', variant: 'warning' },
  IN_PROGRESS: { text: 'In progress', variant: 'info' },
  DONE: { text: 'Done', variant: 'success' },
  CANCELLED: { text: 'Cancelled', variant: 'default' },
}

const PRIORITY: Record<Priority, { text: string; variant: 'default' | 'info' | 'warning' | 'danger' }> = {
  LOW: { text: 'Low', variant: 'default' },
  MEDIUM: { text: 'Medium', variant: 'info' },
  HIGH: { text: 'High', variant: 'warning' },
  URGENT: { text: 'Urgent', variant: 'danger' },
}

type Filter = 'open' | 'DONE' | 'all'
const isOpen = (d: OfficerDuty) => d.status === 'ASSIGNED' || d.status === 'IN_PROGRESS'

/**
 * Officer duties.
 *  - Admins and faculty assign work to department officers and follow it.
 *  - Officers see what was given to them, start it and report back when done.
 */
export function DutiesPage() {
  const role = useAppSelector((s) => s.auth.user?.role)
  const isOfficer = role === UserRole.DEPARTMENT_OFFICER
  const canAssign = role === UserRole.ADMIN || role === UserRole.FACULTY
  const [filter, setFilter] = useState<Filter>('open')
  const [assigning, setAssigning] = useState(false)
  const [finishing, setFinishing] = useState<OfficerDuty | null>(null)
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()

  const duties = useQuery({ queryKey: ['duties'], queryFn: () => dutiesApi.list(), enabled: isOfficer || canAssign })
  const all = useMemo(() => duties.data ?? [], [duties.data])
  const shown = filter === 'open' ? all.filter(isOpen) : filter === 'DONE' ? all.filter((d) => d.status === 'DONE') : all
  const openCount = all.filter(isOpen).length
  const overdue = all.filter((d) => isOpen(d) && d.dueAt && isPast(new Date(d.dueAt))).length

  const refresh = (msg: string) => {
    dispatch(addToast({ type: 'success', message: msg }))
    queryClient.invalidateQueries({ queryKey: ['duties'] })
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
  }
  const onError = (e: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) }))

  const start = useMutation({
    mutationFn: (d: OfficerDuty) => dutiesApi.updateStatus(d.id, 'IN_PROGRESS'),
    onSuccess: () => refresh('Marked as in progress. Whoever assigned it was notified.'),
    onError,
  })
  const finish = useMutation({
    mutationFn: ({ d, note }: { d: OfficerDuty; note: string }) => dutiesApi.updateStatus(d.id, 'DONE', note),
    onSuccess: () => {
      setFinishing(null)
      refresh('Done. Whoever assigned it has your report.')
    },
    onError,
  })
  const cancel = useMutation({
    mutationFn: (d: OfficerDuty) => dutiesApi.cancel(d.id),
    onSuccess: () => refresh('Duty cancelled. The officer was notified.'),
    onError,
  })

  if (!isOfficer && !canAssign) {
    return <EmptyState icon={ClipboardList} title="Officer duties" description="Duties are assigned by admins and faculty to department officers." />
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">{isOfficer ? 'My duties' : 'Officer duties'}</h1>
          <p className="text-[var(--text-secondary)]">
            {isOfficer
              ? 'Work assigned to you by admins and faculty. Start it, then mark it done with a short report.'
              : role === UserRole.ADMIN
                ? 'Assign work to department officers and follow it until it is done.'
                : 'Hand tasks to department officers and see when they finish them.'}
          </p>
        </div>
        {canAssign && (
          <Button onClick={() => setAssigning(true)}>
            <Plus className="mr-2 h-4 w-4" /> Assign duty
          </Button>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter duties">
        {(
          [
            ['open', `Open ${openCount}`],
            ['DONE', 'Done'],
            ['all', 'All'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={cn(
              'rounded-full border px-3 py-1 text-sm transition-colors',
              filter === key
                ? 'border-brand-primary bg-brand-primary text-white'
                : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            {label}
          </button>
        ))}
        {overdue > 0 && (
          <span className="ml-auto flex items-center gap-1 text-sm text-red-600 dark:text-red-400">
            <AlertTriangle className="h-4 w-4" /> {overdue} overdue
          </span>
        )}
      </div>

      {duties.isLoading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : duties.isError ? (
        <EmptyState icon={AlertTriangle} title="Could not load duties" description={getErrorMessage(duties.error)} action={{ label: 'Retry', onClick: () => duties.refetch() }} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={filter === 'open' ? 'Nothing open' : 'No duties here'}
          description={isOfficer ? 'New duties appear here, and you get a notification.' : 'Assign a duty to get started.'}
          action={canAssign && filter === 'open' ? { label: 'Assign duty', onClick: () => setAssigning(true) } : undefined}
        />
      ) : (
        <ul className="space-y-3">
          {shown.map((d) => {
            const due = d.dueAt ? new Date(d.dueAt) : null
            const late = !!due && isOpen(d) && isPast(due)
            return (
              <li key={d.id}>
                <Card className={cn('p-4', late && 'border-red-500/50')}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={STATUS[d.status].variant}>{STATUS[d.status].text}</Badge>
                        <Badge variant={PRIORITY[d.priority].variant}>{PRIORITY[d.priority].text} priority</Badge>
                        {late && <Badge variant="danger">Overdue</Badge>}
                      </div>
                      <h2 className="font-semibold text-[var(--text-primary)]">{d.title}</h2>
                      {d.details && <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{d.details}</p>}
                      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-tertiary)]">
                        <span className="flex items-center gap-1">
                          <UserRound className="h-3.5 w-3.5" />
                          {isOfficer
                            ? `From ${d.assignedBy?.name ?? 'staff'}`
                            : `${d.assignedTo?.name ?? 'Officer'}${d.assignedTo?.department ? ` · ${d.assignedTo.department.name}` : ''}`}
                        </span>
                        {due && (
                          <span className={cn('flex items-center gap-1', late && 'text-red-600 dark:text-red-400')}>
                            <CalendarClock className="h-3.5 w-3.5" /> Due {format(due, 'EEE d MMM, h:mm a')}
                          </span>
                        )}
                        <span>Assigned {formatDistanceToNow(new Date(d.createdAt), { addSuffix: true })}</span>
                      </p>
                      {d.officerNote && (
                        <p className="rounded-lg bg-[var(--bg-tertiary)] px-3 py-2 text-sm text-[var(--text-secondary)]">
                          <span className="font-medium text-[var(--text-primary)]">Officer&rsquo;s report: </span>
                          {d.officerNote}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isOfficer && d.status === 'ASSIGNED' && (
                        <Button size="sm" variant="secondary" loading={start.isPending && start.variables?.id === d.id} onClick={() => start.mutate(d)}>
                          <Play className="mr-1 h-4 w-4" /> Start
                        </Button>
                      )}
                      {isOfficer && isOpen(d) && (
                        <Button size="sm" variant="success" onClick={() => setFinishing(d)}>
                          <Check className="mr-1 h-4 w-4" /> Mark done
                        </Button>
                      )}
                      {canAssign && isOpen(d) && (
                        <Button size="sm" variant="ghost" loading={cancel.isPending && cancel.variables?.id === d.id} onClick={() => cancel.mutate(d)}>
                          <X className="mr-1 h-4 w-4" /> Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      {canAssign && <AssignDutyModal open={assigning} onClose={() => setAssigning(false)} onDone={() => refresh('Duty assigned. The officer was notified.')} />}
      <FinishModal
        key={finishing?.id ?? 'none'}
        duty={finishing}
        loading={finish.isPending}
        onClose={() => setFinishing(null)}
        onSubmit={(note) => finishing && finish.mutate({ d: finishing, note })}
      />
    </div>
  )
}

function AssignDutyModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const dispatch = useAppDispatch()
  const officers = useQuery({ queryKey: ['duties', 'officers'], queryFn: dutiesApi.officers, enabled: open })
  const [form, setForm] = useState({ assignedToId: '', title: '', details: '', priority: Priority.MEDIUM as Priority, dueAt: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const create = useMutation({
    mutationFn: dutiesApi.create,
    onSuccess: () => {
      setForm({ assignedToId: '', title: '', details: '', priority: Priority.MEDIUM, dueAt: '' })
      onDone()
      onClose()
    },
    onError: (e) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!form.assignedToId) errs.assignedToId = 'Pick an officer'
    if (form.title.trim().length < 5) errs.title = 'Describe the task in at least 5 characters'
    if (form.title.trim().length > 150) errs.title = 'Keep the title under 150 characters'
    if (form.details.length > 2000) errs.details = 'Keep details under 2000 characters'
    if (form.dueAt && new Date(form.dueAt).getTime() <= Date.now()) errs.dueAt = 'Due date must be in the future'
    setErrors(errs)
    if (Object.keys(errs).length) return
    create.mutate({
      assignedToId: form.assignedToId,
      title: form.title.trim(),
      details: form.details.trim() || undefined,
      priority: form.priority,
      dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : undefined,
    })
  }

  const options = [
    { value: '', label: officers.isLoading ? 'Loading officers…' : 'Choose an officer' },
    ...(officers.data ?? []).map((o) => ({
      value: o.id,
      label: `${o.name} · ${o.department?.name ?? 'No department'} · ${o.openDuties} open`,
    })),
  ]

  return (
    <Modal open={open} onClose={onClose} title="Assign a duty" description="The officer gets a notification and sees it on their dashboard." size="lg">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Select label="Officer" options={options} value={form.assignedToId} onChange={set('assignedToId')} error={errors.assignedToId} />
        <Input label="Task" placeholder="e.g. Check the projector in Lecture Hall 3 before Monday" value={form.title} onChange={set('title')} error={errors.title} maxLength={150} />
        <Textarea label="Details (optional)" rows={3} value={form.details} onChange={set('details')} error={errors.details} maxLength={2000} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Priority"
            value={form.priority}
            onChange={set('priority')}
            options={(Object.keys(PRIORITY) as Priority[]).map((p) => ({ value: p, label: PRIORITY[p].text }))}
          />
          <Input label="Due (optional)" type="datetime-local" value={form.dueAt} onChange={set('dueAt')} error={errors.dueAt} />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Assign
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function FinishModal({
  duty,
  loading,
  onClose,
  onSubmit,
}: {
  duty: OfficerDuty | null
  loading: boolean
  onClose: () => void
  onSubmit: (note: string) => void
}) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (note.trim().length < 3) return setError('Write a short report of what you did')
    onSubmit(note.trim())
  }
  return (
    <Modal open={!!duty} onClose={onClose} title="Mark as done" description={duty?.title} size="md">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Textarea
          label="What did you do?"
          rows={3}
          placeholder="e.g. Replaced the projector bulb and tested it with a laptop."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={error}
          maxLength={1000}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="success" loading={loading}>
            Mark done
          </Button>
        </div>
      </form>
    </Modal>
  )
}
