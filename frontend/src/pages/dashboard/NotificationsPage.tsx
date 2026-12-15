import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Bell, ExternalLink } from 'lucide-react'
import { formatRelative } from '@/utils/format'
import { notificationsApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { Notification } from '@/types'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

/** Where a notification about an entity should take the user. */
const ROUTES: Record<string, (id: string) => string> = {
  Complaint: (id) => `/dashboard/complaints?id=${id}`,
  Booking: () => '/dashboard/bookings',
  MaintenanceRequest: () => '/dashboard/maintenance',
  TransportRequest: () => '/dashboard/transport',
  LostFoundItem: () => '/dashboard/lost-found',
  Announcement: () => '/dashboard/announcements',
  EventRegistration: () => '/dashboard/events',
}

export function NotificationsPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const syncBell = () => queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] })
  const [items, setItems] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await notificationsApi.getAll({ page: 1, limit: 50 })
      setItems(res.data ?? [])
      setUnreadCount(res.meta?.unreadCount ?? res.data?.filter((n) => !n.isRead).length ?? 0)
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const markOne = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id)
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      )
      setUnreadCount((c) => Math.max(0, c - 1))
      syncBell()
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    }
  }

  const markAll = async () => {
    setBusy(true)
    try {
      await notificationsApi.markAllAsRead()
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadCount(0)
      syncBell()
      dispatch(addToast({ type: 'success', message: 'All notifications marked as read' }))
    } catch (error) {
      dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Notifications</h1>
          <p className="text-[var(--text-secondary)]">
            {unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" loading={busy} onClick={markAll}>
            Mark all as read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="Updates about complaints, bookings, and events will show up here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card
              key={item.id}
              className={`p-4 ${!item.isRead ? 'border-brand-primary/40 bg-brand-primary/5' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-[var(--text-primary)]">{item.title}</h3>
                    {!item.isRead && <Badge variant="primary">New</Badge>}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">{item.message}</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-2" title={new Date(item.createdAt).toLocaleString()}>
                    {formatRelative(item.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  {item.relatedEntityType && item.relatedEntityId && ROUTES[item.relatedEntityType] && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (!item.isRead) markOne(item.id)
                        navigate(ROUTES[item.relatedEntityType!](item.relatedEntityId!))
                      }}
                    >
                      <ExternalLink className="w-4 h-4 mr-1" /> Open
                    </Button>
                  )}
                  {!item.isRead && (
                    <Button size="sm" variant="secondary" onClick={() => markOne(item.id)}>
                      Mark read
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
