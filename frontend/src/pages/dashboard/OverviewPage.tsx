import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  FileText,
  Calendar,
  BookOpen,
  Star,
  PartyPopper,
  Wrench,
  Megaphone,
  Bell,
} from 'lucide-react'
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { complaintsApi, bookingsApi, getErrorMessage } from '@/api'

const quickLinks = [
  { label: 'File a complaint', path: '/dashboard/complaints', icon: FileText },
  { label: 'Book a facility', path: '/dashboard/bookings', icon: Calendar },
  { label: 'Browse past papers', path: '/dashboard/past-papers', icon: BookOpen },
  { label: 'Teacher reviews', path: '/dashboard/teacher-reviews', icon: Star },
  { label: 'Campus events', path: '/dashboard/events', icon: PartyPopper },
  { label: 'Maintenance', path: '/dashboard/maintenance', icon: Wrench },
  { label: 'Announcements', path: '/dashboard/announcements', icon: Megaphone },
  { label: 'Notifications', path: '/dashboard/notifications', icon: Bell },
]

export function OverviewPage() {
  const { user } = useAppSelector((state) => state.auth)
  const dispatch = useAppDispatch()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    complaints: 0,
    bookings: 0,
    pendingBookings: 0,
  })

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      try {
        const [complaints, bookings] = await Promise.all([
          complaintsApi.getAll({ limit: 1, page: 1 }),
          bookingsApi.getAll({ limit: 1, page: 1 }),
        ])
        if (cancelled) return
        setStats({
          complaints: complaints.meta?.total ?? complaints.data?.length ?? 0,
          bookings: bookings.meta?.total ?? bookings.data?.length ?? 0,
          pendingBookings:
            bookings.data?.filter((b) => b.status === 'PENDING').length ?? 0,
        })
      } catch (error) {
        if (!cancelled) {
          dispatch(
            addToast({
              type: 'error',
              message: getErrorMessage(error) || 'Failed to load overview stats',
            })
          )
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
        <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-2">
          Welcome, {user?.name?.split(' ')[0] ?? 'there'}
        </h1>
        <p className="text-[var(--text-secondary)]">
          Your campus services hub — jump into any module below.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Your complaints" value={stats.complaints} icon={FileText} />
          <StatCard title="Your bookings" value={stats.bookings} icon={Calendar} />
          <StatCard
            title="Pending bookings"
            value={stats.pendingBookings}
            icon={Bell}
            description="Awaiting approval"
          />
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Quick links</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {quickLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className="flex items-center gap-3 rounded-lg border border-[var(--border-color)] px-4 py-3 text-[var(--text-primary)] hover:border-brand-primary hover:bg-brand-primary/5 transition-colors"
              >
                <link.icon className="w-5 h-5 text-brand-primary shrink-0" />
                <span className="text-sm font-medium">{link.label}</span>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
