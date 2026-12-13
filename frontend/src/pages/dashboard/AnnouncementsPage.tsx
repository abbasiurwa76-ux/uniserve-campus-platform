import { useEffect, useState } from 'react'
import { Megaphone } from 'lucide-react'
import { announcementsApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { Announcement } from '@/types'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

export function AnnouncementsPage() {
  const dispatch = useAppDispatch()
  const [items, setItems] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      try {
        const res = await announcementsApi.getAll({ page: 1, limit: 30 })
        if (!cancelled) setItems(res.data ?? [])
      } catch (error) {
        if (!cancelled) {
          dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [dispatch])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Announcements</h1>
        <p className="text-[var(--text-secondary)]">Official campus updates</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements"
          description="When the admin posts updates, they will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-2 whitespace-pre-wrap">
                    {item.content}
                  </p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-3">
                    {item.createdBy?.name ?? 'Campus admin'} ·{' '}
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  {item.targetRole && <Badge variant="info">{item.targetRole}</Badge>}
                  <Badge variant={item.isActive ? 'success' : 'default'}>
                    {item.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
