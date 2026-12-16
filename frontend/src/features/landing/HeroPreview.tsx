import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Bell,
  BookOpen,
  Bot,
  Bus,
  Calendar,
  CheckCircle2,
  FileText,
  ShieldAlert,
  Sparkles,
  Ticket,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

/** Example activity, cycling to show what the AI does with each kind of request. */
const FEED: Array<{
  icon: LucideIcon
  what: string
  detail: string
  verdict: string
  tone: 'ok' | 'held' | 'route'
}> = [
  {
    icon: FileText,
    what: 'Complaint · "AC not working in Lab 4"',
    detail: 'Read by AI, matched to Maintenance (92% sure)',
    verdict: 'Routed in 1.2s',
    tone: 'route',
  },
  {
    icon: Calendar,
    what: 'Booking · Meeting Room A, Thu 11:00',
    detail: 'Slot free, purpose looks fine',
    verdict: 'Confirmed instantly',
    tone: 'ok',
  },
  {
    icon: BookOpen,
    what: 'Past paper · CS-301 Mid-term 2025',
    detail: 'No spam signals in title or notes',
    verdict: 'Published',
    tone: 'ok',
  },
  {
    icon: ShieldAlert,
    what: 'Ride post · "EARN 5000 DAILY, WhatsApp me"',
    detail: 'Promotion and all-caps detected',
    verdict: 'Held for admin',
    tone: 'held',
  },
  {
    icon: Ticket,
    what: 'Event · AI Workshop Series',
    detail: '2 tickets, Raast reference attached',
    verdict: 'Seats held',
    tone: 'ok',
  },
]

const TONE = {
  ok: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  route: 'bg-brand-primary/15 text-brand-primary',
  held: 'bg-red-500/15 text-red-600 dark:text-red-400',
}

const SERVICES: Array<{ icon: LucideIcon; label: string; value: string }> = [
  { icon: Calendar, label: 'Bookings today', value: '18' },
  { icon: Wrench, label: 'Open repairs', value: '6' },
  { icon: Bus, label: 'Buses running', value: '5' },
]

/**
 * The product window in the hero: a compact admin view with the AI feed
 * working through requests, so visitors see the idea in a few seconds.
 */
export function HeroPreview() {
  const reduce = useReducedMotion()
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (reduce) return
    const id = window.setInterval(() => setTick((t) => t + 1), 2600)
    return () => window.clearInterval(id)
  }, [reduce])

  // Newest on top, three visible.
  const visible = [0, 1, 2].map((k) => FEED[(tick + FEED.length - k) % FEED.length])
  const handled = 1284 + tick

  return (
    <div className="relative" aria-label="Preview of the UniServe dashboard" role="img">
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl">
        {/* window bar */}
        <div className="flex items-center gap-2 border-b border-[var(--border-color)] bg-[var(--bg-tertiary)] px-4 py-3">
          <div className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-500/80" />
            <span className="h-3 w-3 rounded-full bg-yellow-500/80" />
            <span className="h-3 w-3 rounded-full bg-green-500/80" />
          </div>
          <div className="ml-3 flex-1 truncate rounded bg-[var(--bg-secondary)] px-3 py-1 text-xs text-[var(--text-tertiary)]">
            uniserve.edu/admin
          </div>
          <Bell className="h-4 w-4 text-[var(--text-tertiary)]" />
        </div>

        <div className="space-y-4 p-5">
          {/* headline numbers */}
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-tertiary)]">Handled by AI this week</p>
              <p className="text-3xl font-bold tabular-nums text-[var(--text-primary)]">{handled.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-tertiary)]">Needs a person</p>
              <p className="text-3xl font-bold tabular-nums text-red-600 dark:text-red-400">3</p>
            </div>
          </div>

          {/* share of requests the AI closes itself */}
          <div>
            <div className="mb-1 flex justify-between text-xs text-[var(--text-tertiary)]">
              <span>Auto-approved</span>
              <span>Held for review</span>
            </div>
            <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
              <span className="h-full rounded-l-full bg-emerald-500" style={{ width: '91%' }} />
              <span className="h-full rounded-r-full bg-red-500/80" style={{ width: '9%' }} />
            </div>
          </div>

          {/* live feed */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <Bot className="h-3.5 w-3.5 text-brand-primary" /> AI at work
              <span className="relative ml-1 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
            </p>
            <ul className="space-y-2">
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((item, i) => (
                  <motion.li
                    key={`${tick - i}`}
                    layout
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: i === 2 ? 0.55 : 1, y: 0 }}
                    exit={{ opacity: 0, y: 16 }}
                    transition={{ duration: 0.35 }}
                    className="flex items-center gap-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONE[item.tone]}`}>
                      <item.icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--text-primary)]">{item.what}</span>
                      <span className="block truncate text-xs text-[var(--text-tertiary)]">{item.detail}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONE[item.tone]}`}>
                      {item.verdict}
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>

          {/* service tiles */}
          <div className="grid grid-cols-3 gap-2">
            {SERVICES.map((s) => (
              <div key={s.label} className="rounded-lg border border-[var(--border-color)] p-3">
                <s.icon className="mb-1 h-4 w-4 text-brand-primary" />
                <p className="text-lg font-bold tabular-nums text-[var(--text-primary)]">{s.value}</p>
                <p className="truncate text-[11px] text-[var(--text-tertiary)]">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* floating cards */}
      <motion.div
        animate={reduce ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute -left-8 bottom-24 hidden items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 shadow-xl sm:flex"
      >
        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
        <div>
          <p className="text-xs font-semibold text-[var(--text-primary)]">Booking confirmed</p>
          <p className="text-[11px] text-[var(--text-tertiary)]">No waiting for an admin</p>
        </div>
      </motion.div>
      <motion.div
        animate={reduce ? undefined : { y: [0, 8, 0] }}
        transition={{ duration: 5, repeat: Infinity }}
        className="absolute -bottom-5 -right-4 hidden items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 shadow-xl sm:flex"
      >
        <Bus className="h-5 w-5 text-brand-primary" />
        <div>
          <p className="text-xs font-semibold text-[var(--text-primary)]">Route 2 · Bahria Town</p>
          <p className="text-[11px] text-[var(--text-tertiary)]">Leaves campus 4:15 PM</p>
        </div>
      </motion.div>
      <motion.div
        animate={reduce ? undefined : { rotate: [0, 6, 0] }}
        transition={{ duration: 6, repeat: Infinity }}
        className="absolute -right-3 -top-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-lg"
      >
        <Sparkles className="h-6 w-6" />
      </motion.div>
    </div>
  )
}
