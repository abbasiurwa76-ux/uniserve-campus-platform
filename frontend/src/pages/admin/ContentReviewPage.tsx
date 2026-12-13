import { FormEvent, useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { moderationApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { ModerationStatus, STATUS_COLORS } from '@/utils/constants'
import type { ModerationContentType, ModerationQueueItem } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Textarea'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

const TYPE_LABELS: Record<ModerationContentType, string> = {
  'past-paper': 'Past paper',
  'teacher-review': 'Teacher review',
  maintenance: 'Maintenance',
  event: 'Event',
}

export function ContentReviewPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<ModerationQueueItem[]>([])
  const [loading, setLoading] = useState(true)
  const [actionKey, setActionKey] = useState<string | null>(null)
  const [rejectTarget, setRejectTarget] = useState<ModerationQueueItem | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const queue = await moderationApi.getQueue()
      setItems(
        queue.filter(
          (item) =>
            item.moderationStatus === ModerationStatus.PENDING ||
            item.moderationStatus === ModerationStatus.AI_APPROVED
        )
      )
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleApprove = async (item: ModerationQueueItem) => {
    const key = `${item.type}:${item.id}`
    setActionKey(key)
    try {
      await moderationApi.approve(item.type, item.id)
      dispatch(addToast({ type: 'success', message: 'Content approved' }))
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setActionKey(null)
    }
  }

  const handleRejectSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!rejectTarget) return
    if (!rejectReason.trim() || rejectReason.trim().length < 3) {
      dispatch(addToast({ type: 'error', message: 'Rejection reason is required (min 3 characters)' }))
      return
    }
    const key = `${rejectTarget.type}:${rejectTarget.id}`
    setActionKey(key)
    try {
      await moderationApi.reject(rejectTarget.type, rejectTarget.id, rejectReason.trim())
      dispatch(addToast({ type: 'success', message: 'Content rejected' }))
      setRejectTarget(null)
      setRejectReason('')
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setActionKey(null)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Content Review</h1>
        <p className="text-[var(--text-secondary)]">
          Review AI-approved and pending submissions before they go live
        </p>
      </header>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Queue is clear"
          description="No pending or AI-approved items need review right now."
        />
      ) : (
        <section className="space-y-3" aria-label="Content review queue">
          {items.map((item) => {
            const key = `${item.type}:${item.id}`
            return (
              <article key={key}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-[var(--text-primary)]">{item.title}</h2>
                        <Badge variant="info">{TYPE_LABELS[item.type]}</Badge>
                        <Badge className={STATUS_COLORS[item.moderationStatus] || ''}>
                          {item.moderationStatus}
                        </Badge>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap">
                        {item.summary}
                      </p>
                      <p className="text-xs text-[var(--text-tertiary)]">
                        Submitted by{' '}
                        {item.submittedBy
                          ? `${item.submittedBy.name} (${item.submittedBy.email})`
                          : 'Unknown'}{' '}
                        · {new Date(item.createdAt).toLocaleString()}
                      </p>
                      <div className="text-xs text-[var(--text-secondary)] space-y-1">
                        <p>
                          AI score:{' '}
                          {typeof item.aiSpamScore === 'number'
                            ? item.aiSpamScore.toFixed(2)
                            : '—'}
                        </p>
                        <p>AI note: {item.aiReviewNote || '—'}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="success"
                        loading={actionKey === key}
                        onClick={() => handleApprove(item)}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={actionKey === key}
                        onClick={() => {
                          setRejectTarget(item)
                          setRejectReason('')
                        }}
                      >
                        Reject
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
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Reject content"
        description={rejectTarget ? `Reject “${rejectTarget.title}”` : undefined}
        size="sm"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <Textarea
            id="reject-reason"
            label="Reason"
            required
            minLength={3}
            rows={4}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={
                !!rejectTarget && actionKey === `${rejectTarget.type}:${rejectTarget.id}`
              }
            >
              Reject
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
