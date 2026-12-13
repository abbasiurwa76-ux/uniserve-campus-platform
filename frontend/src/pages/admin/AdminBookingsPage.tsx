import { FormEvent, useEffect, useState } from 'react'
import { Calendar } from 'lucide-react'
import { bookingsApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { BookingStatus, STATUS_COLORS } from '@/utils/constants'
import type { Booking } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Textarea'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

function facilityLabel(booking: Booking): string {
  const f = booking.facility
  if (!f) return 'Facility booking'
  const place = f.location || f.building || f.roomNumber
  return place ? `${f.name} (${place})` : f.name
}

export function AdminBookingsPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<string | null>(null)
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await bookingsApi.getAll({
        page: 1,
        limit: 100,
        status: BookingStatus.PENDING,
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

  const handleApprove = async (booking: Booking) => {
    setActionId(booking.id)
    try {
      await bookingsApi.approve(booking.id)
      dispatch(addToast({ type: 'success', message: 'Booking approved' }))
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
    if (!rejectReason.trim() || rejectReason.trim().length < 3) {
      dispatch(
        addToast({
          type: 'error',
          message: 'Rejection reason is required (min 3 characters)',
        })
      )
      return
    }
    setActionId(rejectTarget.id)
    try {
      await bookingsApi.reject(rejectTarget.id, rejectReason.trim())
      dispatch(addToast({ type: 'success', message: 'Booking rejected' }))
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
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Bookings</h1>
        <p className="text-[var(--text-secondary)]">
          Review and approve pending facility booking requests
        </p>
      </header>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No pending bookings"
          description="New booking requests will show up here for approval."
        />
      ) : (
        <section className="space-y-3" aria-label="Pending bookings">
          {items.map((booking) => (
            <article key={booking.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-[var(--text-primary)]">
                        {facilityLabel(booking)}
                      </h2>
                      <Badge className={STATUS_COLORS[booking.status] || ''}>
                        {booking.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">{booking.purpose}</p>
                    <p className="text-xs text-[var(--text-tertiary)] mt-2">
                      {booking.user?.name ?? 'User'}
                      {booking.user?.email ? ` · ${booking.user.email}` : ''}
                      {` · ${new Date(booking.startTime).toLocaleString()} → ${new Date(booking.endTime).toLocaleString()}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      loading={actionId === booking.id}
                      onClick={() => handleApprove(booking)}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={actionId === booking.id}
                      onClick={() => {
                        setRejectTarget(booking)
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
        title="Reject booking"
        description="Provide a reason for the requester"
        size="sm"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4" noValidate>
          <Textarea
            id="reject-booking-reason"
            label="Reason"
            required
            minLength={3}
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
