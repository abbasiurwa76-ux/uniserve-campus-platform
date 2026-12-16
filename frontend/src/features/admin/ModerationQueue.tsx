import { FormEvent, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, formatDistanceToNow } from 'date-fns'
import { Ban, Bot, CalendarDays, Check, ExternalLink, Eye, MapPin, ShieldCheck, X } from 'lucide-react'
import { eventsApi, getErrorMessage, moderationApi, pastPapersApi } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { ModerationContentType, ModerationQueueItem } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Textarea'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

const TYPE_LABELS: Record<ModerationContentType, string> = {
  'past-paper': 'Past paper',
  'teacher-review': 'Teacher review',
  maintenance: 'Maintenance',
  event: 'Event',
  'ride-post': 'Ride sharing',
  complaint: 'Complaint',
}

const STATUS_META: Record<string, { text: string; variant: 'warning' | 'info' | 'danger' | 'success' }> = {
  PENDING: { text: 'Not checked by AI', variant: 'warning' },
  AI_APPROVED: { text: 'AI: looks fine', variant: 'info' },
  SPAM: { text: 'Held by AI', variant: 'danger' },
  APPROVED: { text: 'Published by AI', variant: 'success' },
}

const PREVIEWABLE: ModerationContentType[] = ['past-paper', 'event']

const keyOf = (i: ModerationQueueItem) => `${i.type}:${i.id}`

/**
 * The AI publishes clean submissions itself. Admins work from two lists:
 *  - spam: what the AI held back; release it ("Not spam") or reject it.
 *  - auto: what the AI published in the last 7 days; take down any mistake.
 */
export function ModerationQueue({ mode }: { mode: 'auto' | 'spam' }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [type, setType] = useState<ModerationContentType | 'ALL'>('ALL')
  const [preview, setPreview] = useState<ModerationQueueItem | null>(null)
  const [rejecting, setRejecting] = useState<ModerationQueueItem | null>(null)

  const queue = useQuery({
    queryKey: ['moderation', mode],
    queryFn: async () => {
      if (mode === 'spam') return moderationApi.getSpam()
      // Anything never screened (older data) first, then the AI's own approvals.
      const [queue, auto] = await Promise.all([moderationApi.getQueue(), moderationApi.getAutoApproved()])
      return [...queue.filter((i) => i.moderationStatus !== 'SPAM'), ...auto]
    },
  })
  const items = useMemo(() => queue.data ?? [], [queue.data])
  const counts = useMemo(() => {
    const c: Partial<Record<ModerationContentType, number>> = {}
    for (const i of items) c[i.type] = (c[i.type] ?? 0) + 1
    return c
  }, [items])
  // Fall back to "All" once the last item of the chosen type is handled.
  const activeType = type !== 'ALL' && !counts[type] ? 'ALL' : type
  const shown = activeType === 'ALL' ? items : items.filter((i) => i.type === activeType)

  const done = (msg: string) => {
    dispatch(addToast({ type: 'success', message: msg }))
    queryClient.invalidateQueries({ queryKey: ['moderation'] })
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] })
  }
  const onError = (e: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(e) }))

  const approve = useMutation({
    mutationFn: (i: ModerationQueueItem) => moderationApi.approve(i.type, i.id),
    onSuccess: (_, i) => {
      done(mode === 'spam' ? `Released: the ${TYPE_LABELS[i.type].toLowerCase()} is live and the student was told.` : `${TYPE_LABELS[i.type]} approved. The student was notified.`)
      setPreview(null)
    },
    onError,
  })
  const reject = useMutation({
    mutationFn: ({ item, reason }: { item: ModerationQueueItem; reason: string }) =>
      moderationApi.reject(item.type, item.id, reason),
    onSuccess: () => {
      done(mode === 'auto' ? 'Taken down. The student was told why.' : 'Rejected. The student was told why.')
      setRejecting(null)
      setPreview(null)
    },
    onError,
  })

  const busyKey = approve.isPending ? keyOf(approve.variables) : reject.isPending ? keyOf(reject.variables.item) : null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Content type">
        {(['ALL', ...(Object.keys(TYPE_LABELS) as ModerationContentType[])] as const).map((t) => {
          const n = t === 'ALL' ? items.length : counts[t] ?? 0
          if (t !== 'ALL' && !n) return null
          return (
            <button
              key={t}
              role="tab"
              aria-selected={activeType === t}
              onClick={() => setType(t)}
              className={cn(
                'rounded-full border px-3 py-1 text-sm transition-colors',
                activeType === t
                  ? 'border-brand-primary bg-brand-primary text-white'
                  : 'border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {t === 'ALL' ? 'All' : TYPE_LABELS[t]} <span className="opacity-75">{n}</span>
            </button>
          )
        })}
      </div>

      {queue.isLoading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : queue.isError ? (
        <EmptyState icon={Ban} title="Could not load the queue" description={getErrorMessage(queue.error)} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={mode === 'spam' ? 'Nothing held back' : 'No AI decisions this week'}
          description={
            mode === 'spam'
              ? 'The AI has not held anything for you to check.'
              : 'Submissions the AI publishes on its own will show up here for 7 days.'
          }
        />
      ) : (
        <ul className="space-y-3" aria-label={mode === 'spam' ? 'Held by AI' : 'Published by AI'}>
          {shown.map((item) => {
            const status = STATUS_META[item.moderationStatus]
            const busy = busyKey === keyOf(item)
            const live = item.moderationStatus === 'APPROVED'
            return (
              <li key={keyOf(item)}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>{TYPE_LABELS[item.type]}</Badge>
                        {status && <Badge variant={status.variant}>{status.text}</Badge>}
                      </div>
                      <h2 className="font-semibold text-[var(--text-primary)]">{item.title}</h2>
                      <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{item.summary}</p>
                      <p className="text-xs text-[var(--text-tertiary)]">
                        {item.submittedBy ? `${item.submittedBy.name} · ${item.submittedBy.email}` : 'Unknown user'} ·{' '}
                        {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                      </p>
                      {item.aiReviewNote && (
                        <p className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                          <Bot className="h-3.5 w-3.5" /> {item.aiReviewNote}
                          {typeof item.aiSpamScore === 'number' && ` (spam score ${Math.round(item.aiSpamScore * 100)}%)`}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {PREVIEWABLE.includes(item.type) && (
                        <Button size="sm" variant="secondary" onClick={() => setPreview(item)}>
                          <Eye className="mr-1 h-4 w-4" /> Open
                        </Button>
                      )}
                      {!live && (
                        <Button size="sm" variant="success" loading={approve.isPending && busy} disabled={busy} onClick={() => approve.mutate(item)}>
                          <Check className="mr-1 h-4 w-4" /> {mode === 'spam' ? 'Not spam, publish' : 'Approve'}
                        </Button>
                      )}
                      <Button size="sm" variant={live ? 'secondary' : 'danger'} disabled={busy} onClick={() => setRejecting(item)}>
                        <X className="mr-1 h-4 w-4" /> {live ? 'Take down' : 'Reject'}
                      </Button>
                    </div>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      {preview && (
        <PreviewModal
          item={preview}
          onClose={() => setPreview(null)}
          onApprove={() => approve.mutate(preview)}
          onReject={() => setRejecting(preview)}
          approving={approve.isPending}
        />
      )}
      <RejectModal
        key={rejecting ? keyOf(rejecting) : 'none'}
        item={rejecting}
        loading={reject.isPending}
        onClose={() => setRejecting(null)}
        onSubmit={(reason) => rejecting && reject.mutate({ item: rejecting, reason })}
      />
    </div>
  )
}

const REASONS = ['Wrong or incomplete information', 'Duplicate of an existing post', 'Not appropriate for campus', 'Unreadable file']

function RejectModal({
  item,
  loading,
  onClose,
  onSubmit,
}: {
  item: ModerationQueueItem | null
  loading: boolean
  onClose: () => void
  onSubmit: (reason: string) => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = reason.trim()
    if (r.length < 3) return setError('Tell the student why (at least 3 characters)')
    if (r.length > 1000) return setError('Keep it under 1000 characters')
    onSubmit(r)
  }

  return (
    <Modal open={!!item} onClose={onClose} title="Reject" description={item ? item.title : undefined} size="sm">
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="flex flex-wrap gap-1.5">
          {REASONS.map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} className="rounded-full border border-[var(--border-color)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-brand-primary">
              {r}
            </button>
          ))}
        </div>
        <Textarea label="Reason (sent to the student)" rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} error={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={loading}>
            Reject
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function PreviewModal({
  item,
  onClose,
  onApprove,
  onReject,
  approving,
}: {
  item: ModerationQueueItem
  onClose: () => void
  onApprove: () => void
  onReject: () => void
  approving: boolean
}) {
  return (
    <Modal open onClose={onClose} title={item.title} description={TYPE_LABELS[item.type]} size="xl">
      <div className="space-y-4">
        {item.type === 'past-paper' ? <PaperPreview id={item.id} title={item.title} /> : <EventPreview id={item.id} />}
        <div className="flex justify-end gap-2 border-t border-[var(--border-color)] pt-4">
          <Button variant="danger" onClick={onReject}>
            <X className="mr-1 h-4 w-4" /> Reject
          </Button>
          <Button variant="success" loading={approving} onClick={onApprove}>
            <Check className="mr-1 h-4 w-4" /> Approve
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function PaperPreview({ id, title }: { id: string; title: string }) {
  const [file, setFile] = useState<{ url: string; type: string } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let url = ''
    let cancelled = false
    pastPapersApi
      .download(id, true)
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
  }, [id])

  if (error) return <p className="text-sm text-red-500">{error}</p>
  if (!file) return <div className="h-[60vh] animate-pulse rounded-lg bg-[var(--bg-secondary)]" aria-label="Loading paper" />
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]">
        {file.type.startsWith('image/') ? (
          <img src={file.url} alt={title} className="mx-auto max-h-[65vh] w-full object-contain" />
        ) : (
          <iframe title={title} src={file.url} className="h-[65vh] w-full bg-white" />
        )}
      </div>
      <Button size="sm" variant="ghost" onClick={() => window.open(file.url, '_blank', 'noopener')}>
        <ExternalLink className="mr-1 h-4 w-4" /> Open in new tab
      </Button>
    </div>
  )
}

function EventPreview({ id }: { id: string }) {
  const event = useQuery({ queryKey: ['events', 'detail', id], queryFn: () => eventsApi.getById(id) })
  if (event.isLoading) return <div className="h-64 animate-pulse rounded-lg bg-[var(--bg-secondary)]" />
  if (event.isError || !event.data) return <p className="text-sm text-red-500">{getErrorMessage(event.error)}</p>
  const e = event.data
  const fee = Number(e.feeAmount ?? 0)
  return (
    <div className="space-y-3">
      {e.posterUrl ? (
        <img src={e.posterUrl} alt={`${e.title} poster`} className="mx-auto max-h-[50vh] rounded-lg object-contain" />
      ) : (
        <p className="rounded-lg bg-[var(--bg-secondary)] p-4 text-center text-sm text-[var(--text-tertiary)]">No poster uploaded</p>
      )}
      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <p className="flex items-center gap-2 text-[var(--text-secondary)]">
          <CalendarDays className="h-4 w-4" /> {format(new Date(e.startTime), 'EEE d MMM yyyy, h:mm a')} – {format(new Date(e.endTime), 'h:mm a')}
        </p>
        <p className="flex items-center gap-2 text-[var(--text-secondary)]">
          <MapPin className="h-4 w-4" /> {e.location}
        </p>
        <p className="text-[var(--text-secondary)]">
          {e.isPaid && fee > 0 ? `PKR ${fee.toLocaleString()} per ticket` : 'Free'} · {e.capacity ?? 'Unlimited'} seats
        </p>
        {e.externalLink && (
          <a href={e.externalLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-brand-primary hover:underline">
            <ExternalLink className="h-4 w-4" /> {e.externalLink}
          </a>
        )}
      </div>
      <p className="whitespace-pre-line text-sm text-[var(--text-secondary)]">{e.description}</p>
    </div>
  )
}
