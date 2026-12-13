import { FormEvent, useEffect, useState } from 'react'
import { CreditCard } from 'lucide-react'
import { eventsApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { STATUS_COLORS } from '@/utils/constants'
import type { EventRegistration } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Textarea'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

function feeDisplay(reg: EventRegistration): string {
  const fromReg = Number(reg.amountPaid)
  if (Number.isFinite(fromReg) && fromReg > 0) return `PKR ${fromReg.toLocaleString()}`
  const fromEvent = Number(reg.event?.feeAmount ?? 0)
  return `PKR ${Number.isFinite(fromEvent) ? fromEvent.toLocaleString() : '0'}`
}

export function EventPaymentsPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<EventRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<string | null>(null)
  const [rejectTarget, setRejectTarget] = useState<EventRegistration | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const list = await eventsApi.getPendingPayments()
      setItems(list)
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleApprove = async (reg: EventRegistration) => {
    setActionId(reg.id)
    try {
      await eventsApi.approvePayment(reg.id)
      dispatch(addToast({ type: 'success', message: 'Payment approved' }))
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setActionId(null)
    }
  }

  const handleRejectSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!rejectTarget) return
    setActionId(rejectTarget.id)
    try {
      await eventsApi.rejectPayment(
        rejectTarget.id,
        rejectReason.trim() || undefined
      )
      dispatch(addToast({ type: 'success', message: 'Payment rejected' }))
      setRejectTarget(null)
      setRejectReason('')
      await load()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setActionId(null)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Event Payments</h1>
        <p className="text-[var(--text-secondary)]">
          Approve or reject paid event registrations awaiting confirmation
        </p>
      </header>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No pending payments"
          description="Paid registrations waiting for approval will appear here."
        />
      ) : (
        <section className="space-y-3" aria-label="Pending event payments">
          {items.map((reg) => (
            <article key={reg.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-[var(--text-primary)]">
                        {reg.event?.title ?? 'Event'}
                      </h2>
                      <Badge className={STATUS_COLORS[reg.status] || ''}>
                        {String(reg.status).replace(/_/g, ' ')}
                      </Badge>
                      {reg.paymentStatus && (
                        <Badge variant="info">{reg.paymentStatus}</Badge>
                      )}
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">
                      {reg.user?.name ?? 'Student'}
                      {reg.user?.registrationId ? ` · ${reg.user.registrationId}` : ''}
                      {reg.user?.email ? ` · ${reg.user.email}` : ''}
                    </p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-2">
                      Amount: {feeDisplay(reg)}
                      {reg.raastReference ? ` · Ref: ${reg.raastReference}` : ''}
                      {` · Submitted ${new Date(reg.createdAt).toLocaleString()}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      loading={actionId === reg.id}
                      onClick={() => handleApprove(reg)}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={actionId === reg.id}
                      onClick={() => {
                        setRejectTarget(reg)
                        setRejectReason('')
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              </Card>
            </article>
          ))}
        </section>
      )}

      <Modal
        open={!!rejectTarget}
        onClose={() => {
          setRejectTarget(null)
          setRejectReason('')
        }}
        title="Reject payment"
        description="Optionally provide a reason for the student"
        size="sm"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <Textarea
            id="reject-payment-reason"
            label="Reason (optional)"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" variant="danger" loading={!!actionId}>
              Reject
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setRejectTarget(null)
                setRejectReason('')
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
