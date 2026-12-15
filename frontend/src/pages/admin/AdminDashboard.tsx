import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FileText,
  Calendar,
  CreditCard,
  ShieldCheck,
  CheckCircle,
  Clock,
  Brain,
} from 'lucide-react'
import { bookingsApi, eventsApi, moderationApi, getErrorMessage } from '@/api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { BookingStatus, ModerationStatus } from '@/utils/constants'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { AdminAnalytics, useDashboardStats } from '@/pages/dashboard/OverviewPage'
import { isAdminStats } from '@/api'

function CampusAnalytics() {
  const stats = useDashboardStats()
  if (stats.isLoading) return <LoadingSpinner />
  if (!isAdminStats(stats.data)) return null
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-[var(--text-primary)]">Campus analytics</h2>
      <AdminAnalytics s={stats.data} />
    </section>
  )
}

interface DashboardCounts {
  moderationQueue: number | null
  pendingPayments: number | null
  pendingBookings: number | null
}

export function AdminDashboard() {
  const dispatch = useAppDispatch()
  const [loading, setLoading] = useState(true)
  const [counts, setCounts] = useState<DashboardCounts>({
    moderationQueue: null,
    pendingPayments: null,
    pendingBookings: null,
  })

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      const next: DashboardCounts = {
        moderationQueue: null,
        pendingPayments: null,
        pendingBookings: null,
      }

      try {
        const queue = await moderationApi.getQueue()
        next.moderationQueue = queue.filter(
          (item) =>
            item.moderationStatus === ModerationStatus.PENDING ||
            item.moderationStatus === ModerationStatus.AI_APPROVED
        ).length
      } catch {
        /* graceful fallback */
      }

      try {
        const payments = await eventsApi.getPendingPayments()
        next.pendingPayments = payments.length
      } catch {
        /* graceful fallback */
      }

      try {
        const bookings = await bookingsApi.getAll({
          page: 1,
          limit: 1,
          status: BookingStatus.PENDING,
        })
        next.pendingBookings = bookings.meta?.total ?? bookings.data?.length ?? 0
      } catch {
        /* graceful fallback */
      }

      if (!cancelled) {
        setCounts(next)
        setLoading(false)
      }
    }

    load().catch((error) => {
      if (!cancelled) {
        dispatch(addToast({ type: 'error', message: getErrorMessage(error) }))
        setLoading(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [dispatch])

  const display = (value: number | null) => (value === null ? '—' : value)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-2">Admin Dashboard</h1>
        <p className="text-[var(--text-secondary)]">System overview and key metrics</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <StatCard
              title="Moderation queue"
              value={display(counts.moderationQueue)}
              icon={ShieldCheck}
              description="Pending / AI-approved items"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <StatCard
              title="Pending payments"
              value={display(counts.pendingPayments)}
              icon={CreditCard}
              description="Paid events awaiting approval"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <StatCard
              title="Pending bookings"
              value={display(counts.pendingBookings)}
              icon={Calendar}
              description="Facility requests awaiting approval"
            />
          </motion.div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Quick links</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Link to="/admin/review" className="inline-flex">
                  <Button size="sm" variant="secondary" type="button">
                    <ShieldCheck className="w-4 h-4 mr-1" />
                    Content Review
                  </Button>
                </Link>
                <Link to="/admin/event-payments" className="inline-flex">
                  <Button size="sm" variant="secondary" type="button">
                    <CreditCard className="w-4 h-4 mr-1" />
                    Event Payments
                  </Button>
                </Link>
                <Link to="/admin/bookings" className="inline-flex">
                  <Button size="sm" variant="secondary" type="button">
                    <Calendar className="w-4 h-4 mr-1" />
                    Bookings
                  </Button>
                </Link>
                <Link to="/admin/facilities" className="inline-flex">
                  <Button size="sm" variant="secondary" type="button">
                    <FileText className="w-4 h-4 mr-1" />
                    Facilities
                  </Button>
                </Link>
                <Link to="/admin/spam" className="inline-flex">
                  <Button size="sm" variant="secondary" type="button">
                    Spam queue
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>System Health</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">API</p>
                      <p className="text-sm text-[var(--text-tertiary)]">Connected</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-green-600">Live</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <Brain className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">Moderation</p>
                      <p className="text-sm text-[var(--text-tertiary)]">
                        {counts.moderationQueue === null
                          ? 'Unavailable'
                          : `${counts.moderationQueue} in queue`}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-green-600">Active</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--text-primary)]">Approvals</p>
                      <p className="text-sm text-[var(--text-tertiary)]">
                        Payments & bookings pending review
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-amber-600">
                    {(counts.pendingPayments ?? 0) + (counts.pendingBookings ?? 0)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
      <CampusAnalytics />
    </div>
  )
}
