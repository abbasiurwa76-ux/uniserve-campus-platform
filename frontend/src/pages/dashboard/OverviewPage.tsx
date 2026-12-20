import { MyDutiesCard } from '@/features/duties/MyDutiesCard'
import { useNow } from '@/hooks/useNow'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  Bell,
  Brain,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Inbox,
  PackageSearch,
  PartyPopper,
  Star,
  Timer,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react'
import { dashboardApi, getErrorMessage, isAdminStats, isDepartmentStats, isPersonalStats } from '@/api'
import { useAppSelector } from '@/store/hooks'
import type { AdminStats, Counts, DepartmentStats, PersonalStats } from '@/types'
import { PRIORITY_COLORS, STATUS_COLORS, UserRole } from '@/utils/constants'
import { formatEnumValue, formatRelative } from '@/utils/format'
import { StatCard } from '@/components/ui/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { HBarChart, TrendChart } from '@/components/dashboard/Charts'
import { cn } from '@/lib/cn'

const STATUS_ORDER = ['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED', 'RESOLVED', 'CLOSED', 'REJECTED']
const PRIORITY_ORDER = ['URGENT', 'HIGH', 'MEDIUM', 'LOW']

const toBars = (counts: Counts, order: string[]) =>
  order.filter((k) => counts[k] !== undefined).map((k) => ({ name: formatEnumValue(k), value: counts[k] ?? 0 }))

const pct = (v: number | null) => (v == null ? '-' : `${Math.round(v * 100)}%`)

export function useDashboardStats() {
  return useQuery({ queryKey: ['dashboard'], queryFn: dashboardApi.getStats, refetchInterval: 60_000 })
}

export function OverviewPage() {
  const user = useAppSelector((s) => s.auth.user)
  const stats = useDashboardStats()
  const hour = new Date(useNow()).getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          {greeting}, {user?.name?.split(' ')[0]}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {isDepartmentStats(stats.data) && stats.data.department
            ? `${stats.data.department.name} dashboard`
            : isAdminStats(stats.data)
              ? 'Campus-wide overview'
              : 'Everything you have going on across campus services'}
        </p>
      </header>

      {user?.role === UserRole.DEPARTMENT_OFFICER && <MyDutiesCard />}

      {stats.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : stats.isError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Could not load your dashboard"
          description={getErrorMessage(stats.error)}
          action={{ label: 'Retry', onClick: () => stats.refetch() }}
        />
      ) : isPersonalStats(stats.data) ? (
        <PersonalDashboard s={stats.data} />
      ) : isDepartmentStats(stats.data) ? (
        <DepartmentDashboard s={stats.data} />
      ) : isAdminStats(stats.data) ? (
        <AdminAnalytics s={stats.data} />
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------- student / faculty

function PersonalDashboard({ s }: { s: PersonalStats }) {
  const quick = [
    { label: 'Report a problem', path: '/dashboard/complaints', icon: FileText },
    { label: 'Book a room', path: '/dashboard/bookings', icon: Calendar },
    { label: 'Request transport', path: '/dashboard/transport', icon: Bus },
    { label: 'Lost & found', path: '/dashboard/lost-found', icon: PackageSearch },
    { label: 'Maintenance', path: '/dashboard/maintenance', icon: Wrench },
    { label: 'Events', path: '/dashboard/events', icon: PartyPopper },
  ]
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/dashboard/complaints">
          <StatCard title="Open complaints" value={s.complaints.open} icon={FileText} description={`${s.complaints.total} submitted in total`} />
        </Link>
        <Link to="/dashboard/bookings">
          <StatCard title="Bookings awaiting approval" value={s.bookings.pending} icon={Calendar} description={`${s.bookings.total} bookings`} />
        </Link>
        <Link to="/dashboard/transport">
          <StatCard title="Transport requests pending" value={s.transport.pending} icon={Bus} description={`${s.transport.total} requests`} />
        </Link>
        <Link to="/dashboard/notifications">
          <StatCard title="Unread notifications" value={s.notifications.unread} icon={Bell} description={`${s.events.upcoming} upcoming events`} />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent complaints</CardTitle>
          </CardHeader>
          <CardContent>
            {s.recentComplaints.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">
                You have not reported anything yet.{' '}
                <Link className="text-brand-primary hover:underline" to="/dashboard/complaints">
                  Report a problem
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-color)]">
                {s.recentComplaints.map((c) => (
                  <li key={c.id}>
                    <Link to={`/dashboard/complaints?id=${c.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--text-primary)]">{c.title}</p>
                        <p className="text-xs text-[var(--text-tertiary)]">
                          {c.department ?? 'Awaiting routing'} · updated {formatRelative(c.updatedAt)}
                        </p>
                      </div>
                      <span className={cn('shrink-0 rounded-full px-3 py-1 text-xs font-medium', STATUS_COLORS[c.status])}>
                        {formatEnumValue(c.status)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {quick.map((q) => (
              <Link
                key={q.path}
                to={q.path}
                className="flex flex-col items-center gap-2 rounded-lg border border-[var(--border-color)] p-3 text-center text-xs text-[var(--text-secondary)] transition hover:border-brand-primary hover:text-[var(--text-primary)]"
              >
                <q.icon className="w-5 h-5 text-brand-primary" />
                {q.label}
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- department officer

const QUEUE_LABELS: Record<string, { label: string; path: string; icon: typeof Bus }> = {
  transportPending: { label: 'Trips to approve', path: '/dashboard/transport', icon: Bus },
  transportUpcoming: { label: 'Upcoming approved trips', path: '/dashboard/transport', icon: Bus },
  maintenanceOpen: { label: 'Open maintenance jobs', path: '/dashboard/maintenance', icon: Wrench },
  lostFoundOpen: { label: 'Items on the board', path: '/dashboard/lost-found', icon: PackageSearch },
  lostFoundClaims: { label: 'Claims to verify', path: '/dashboard/lost-found', icon: PackageSearch },
}

function DepartmentDashboard({ s }: { s: DepartmentStats }) {
  if (!s.department || !s.complaints) {
    return <EmptyState icon={Inbox} title="No department yet" description={s.message ?? 'Ask an administrator to assign you to a department.'} />
  }
  const c = s.complaints
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/dashboard/complaints">
          <StatCard title="Open complaints" value={c.open} icon={Inbox} description={`${c.unassigned} unassigned`} />
        </Link>
        <Link to="/dashboard/complaints">
          <StatCard title="Assigned to me" value={c.assignedToMe} icon={UserCheck} description="Open items you own" />
        </Link>
        <StatCard title="Overdue" value={c.overdue} icon={Clock} description="Past their SLA due date" />
        <StatCard
          title="Avg. resolution"
          value={c.avgResolutionHours == null ? '-' : `${c.avgResolutionHours} h`}
          icon={Timer}
          description={c.avgRating == null ? 'No ratings yet' : `Rated ${c.avgRating}/5 (${c.ratingCount})`}
        />
      </div>

      {s.queues && Object.keys(s.queues).length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(s.queues).map(([key, value]) => {
            const meta = QUEUE_LABELS[key]
            if (!meta) return null
            return (
              <Link key={key} to={meta.path}>
                <StatCard title={meta.label} value={value} icon={meta.icon} />
              </Link>
            )
          })}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>New complaints, last 14 days</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={c.trend} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Open complaints by priority</CardTitle>
          </CardHeader>
          <CardContent>
            <HBarChart data={toBars(c.byPriority, PRIORITY_ORDER)} unit="open" emptyText="No open complaints" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Work queue</CardTitle>
        </CardHeader>
        <CardContent>
          {!s.urgentQueue?.length ? (
            <p className="flex items-center gap-2 text-sm text-[var(--text-tertiary)]">
              <CheckCircle2 className="w-4 h-4 text-green-500" /> Nothing open. Nice work.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-[var(--text-tertiary)]">
                    <th className="py-2 pr-4 font-medium">Complaint</th>
                    <th className="py-2 pr-4 font-medium">Priority</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Officer</th>
                    <th className="py-2 font-medium">Age</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {s.urgentQueue.map((q) => (
                    <tr key={q.id}>
                      <td className="py-2 pr-4">
                        <Link to={`/dashboard/complaints?id=${q.id}`} className="font-medium text-[var(--text-primary)] hover:text-brand-primary">
                          {q.title}
                        </Link>
                        <p className="text-xs text-[var(--text-tertiary)]">by {q.submittedBy}</p>
                      </td>
                      <td className="py-2 pr-4">
                        <span className={cn('rounded-full px-2 py-0.5 text-xs', PRIORITY_COLORS[q.priority])}>{formatEnumValue(q.priority)}</span>
                      </td>
                      <td className="py-2 pr-4">
                        <span className={cn('rounded-full px-2 py-0.5 text-xs', STATUS_COLORS[q.status])}>{formatEnumValue(q.status)}</span>
                        {q.isOverdue && <span className="ml-2 text-xs font-medium text-red-600">Overdue</span>}
                      </td>
                      <td className="py-2 pr-4 text-[var(--text-secondary)]">{q.assignedTo ?? 'Unassigned'}</td>
                      <td className="py-2 text-[var(--text-tertiary)]">{formatRelative(q.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}

// ---------------------------------------------------------------- admin

export function AdminAnalytics({ s }: { s: AdminStats }) {
  const c = s.complaints
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/users">
          <StatCard title="Active users" value={s.users.total} icon={Users} description={`${s.users.byRole.STUDENT ?? 0} students · ${s.users.byRole.DEPARTMENT_OFFICER ?? 0} officers`} />
        </Link>
        <Link to="/dashboard/complaints">
          <StatCard title="Open complaints" value={c.open} icon={Inbox} description={`${c.overdue} overdue`} />
        </Link>
        <Link to="/dashboard/complaints?unrouted=true">
          <StatCard title="Needs manual routing" value={c.unrouted} icon={AlertTriangle} description="AI confidence below threshold" />
        </Link>
        <StatCard
          title="AI auto-routed"
          value={pct(s.ai.autoRouteRate)}
          icon={Brain}
          description={`Avg confidence ${pct(s.ai.avgConfidence)} · kept by staff ${pct(s.ai.agreementRate)}`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/bookings">
          <StatCard title="Bookings to approve" value={s.queues.bookingsPending} icon={Calendar} />
        </Link>
        <Link to="/dashboard/maintenance">
          <StatCard title="Open maintenance" value={s.queues.maintenanceOpen} icon={Wrench} />
        </Link>
        <Link to="/dashboard/transport">
          <StatCard title="Transport pending" value={s.queues.transportPending} icon={Bus} />
        </Link>
        <Link to="/dashboard/lost-found">
          <StatCard title="Active lost & found" value={s.queues.lostFoundActive} icon={PackageSearch} />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>New complaints, last 14 days</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={c.trend} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Complaints by status</CardTitle>
          </CardHeader>
          <CardContent>
            <HBarChart data={toBars(c.byStatus, STATUS_ORDER)} unit="complaints" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Departments</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--text-tertiary)]">
                <th className="py-2 pr-4 font-medium">Department</th>
                <th className="py-2 pr-4 text-right font-medium">Total</th>
                <th className="py-2 pr-4 text-right font-medium">Open</th>
                <th className="py-2 pr-4 text-right font-medium">Overdue</th>
                <th className="py-2 text-right font-medium">Avg rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {c.byDepartment.map((d) => (
                <tr key={d.department}>
                  <td className="py-2 pr-4 font-medium text-[var(--text-primary)]">{d.department}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-[var(--text-secondary)]">{d.total}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-[var(--text-secondary)]">{d.open}</td>
                  <td className={cn('py-2 pr-4 text-right tabular-nums', d.overdue ? 'font-semibold text-red-600' : 'text-[var(--text-secondary)]')}>{d.overdue}</td>
                  <td className="py-2 text-right tabular-nums text-[var(--text-secondary)]">
                    {d.avgRating == null ? (
                      '-'
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {d.avgRating.toFixed(1)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
