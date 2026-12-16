import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Ban, Bot, Calendar, Car, ChevronRight, ClipboardList, CreditCard, ShieldCheck, type LucideIcon } from 'lucide-react'
import { bookingsApi, dutiesApi, eventsApi, moderationApi, isAdminStats } from '@/api'
import { BookingStatus } from '@/utils/constants'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { AdminAnalytics, useDashboardStats } from '@/pages/dashboard/OverviewPage'
import { cn } from '@/lib/cn'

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

/** One query for everything waiting on the admin; each part fails independently. */
function useActionCounts() {
  return useQuery({
    queryKey: ['admin-dashboard', 'counts'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const [queue, payments, bookings, auto, duties] = await Promise.allSettled([
        moderationApi.getQueue(),
        eventsApi.getPendingPayments(),
        bookingsApi.getAll({ page: 1, limit: 1, status: BookingStatus.PENDING }),
        moderationApi.getAutoApproved(),
        dutiesApi.list(),
      ])
      const items = queue.status === 'fulfilled' ? queue.value : null
      const waiting = items?.filter((i) => i.moderationStatus !== 'SPAM') ?? null
      return {
        review: waiting ? waiting.filter((i) => i.type !== 'ride-post').length : null,
        rides: waiting ? waiting.filter((i) => i.type === 'ride-post').length : null,
        spam: items ? items.filter((i) => i.moderationStatus === 'SPAM').length : null,
        payments: payments.status === 'fulfilled' ? payments.value.length : null,
        bookings: bookings.status === 'fulfilled' ? bookings.value.meta?.total ?? bookings.value.data.length : null,
        autoApproved: auto.status === 'fulfilled' ? auto.value.length : null,
        openDuties:
          duties.status === 'fulfilled'
            ? duties.value.filter((d) => d.status === 'ASSIGNED' || d.status === 'IN_PROGRESS').length
            : null,
      }
    },
  })
}

interface ActionCardProps {
  to: string
  icon: LucideIcon
  title: string
  hint: string
  count: number | null | undefined
  tone?: 'amber' | 'red' | 'blue'
}

function ActionCard({ to, icon: Icon, title, hint, count, tone = 'amber' }: ActionCardProps) {
  const has = !!count
  const tones = {
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    red: 'bg-red-500/15 text-red-600 dark:text-red-400',
    blue: 'bg-brand-primary/15 text-brand-primary',
  }
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-4 transition-colors hover:border-brand-primary"
    >
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg', has ? tones[tone] : 'bg-[var(--bg-tertiary)] text-[var(--text-tertiary)]')}>
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-[var(--text-primary)]">{title}</span>
        <span className="block text-xs text-[var(--text-tertiary)]">{count === null ? 'Could not load' : has ? hint : 'All clear'}</span>
      </span>
      <span className={cn('text-2xl font-bold', has ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]')}>{count ?? '—'}</span>
      <ChevronRight className="h-4 w-4 text-[var(--text-tertiary)] transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

export function AdminDashboard() {
  const counts = useActionCounts()
  const c = counts.data
  const total = c ? [c.review, c.rides, c.payments, c.bookings, c.spam].reduce<number>((n, v) => n + (v ?? 0), 0) : 0

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Admin Dashboard</h1>
        <p className="text-[var(--text-secondary)]">
          {counts.isLoading ? 'Checking what needs you…' : total ? `${total} item${total === 1 ? '' : 's'} need your attention.` : 'Nothing is waiting on you right now.'}
        </p>
      </header>

      <section aria-label="Needs your attention" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {counts.isLoading ? (
          <div className="col-span-full flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : (
          <>
            <ActionCard to="/admin/spam" icon={Ban} title="Held by AI" hint="Spam, abuse or ads to check" count={c?.spam} tone="red" />
            <ActionCard to="/admin/bookings" icon={Calendar} title="Bookings held" hint="Waiting for your decision" count={c?.bookings} />
            <ActionCard to="/admin/event-payments" icon={CreditCard} title="Payments to verify" hint="Raast transactions to match" count={c?.payments} tone="blue" />
            {!!c?.review && (
              <ActionCard to="/admin/review" icon={ShieldCheck} title="Never screened" hint="Older items the AI has not checked" count={c.review} />
            )}
            {!!c?.rides && (
              <ActionCard to="/admin/transport?tab=rides" icon={Car} title="Ride posts" hint="Older posts waiting" count={c.rides} tone="blue" />
            )}
            <ActionCard to="/admin/duties" icon={ClipboardList} title="Open officer duties" hint="Assigned, not finished yet" count={c?.openDuties} tone="blue" />
          </>
        )}
      </section>

      <section
        aria-label="AI moderation"
        className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-4"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <Bot className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-[var(--text-primary)]">
            {c?.autoApproved == null ? 'AI moderation is on' : `AI published ${c.autoApproved} submission${c.autoApproved === 1 ? '' : 's'} this week without you`}
          </p>
          <p className="text-xs text-[var(--text-tertiary)]">
            Clean complaints, bookings, papers, reviews, events and ride posts go live automatically. Only what it holds back reaches you.
          </p>
        </div>
        <Link to="/admin/review" className="text-sm font-medium text-brand-primary hover:underline">
          See what it approved
        </Link>
      </section>

      <CampusAnalytics />
    </div>
  )
}
