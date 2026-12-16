import { motion } from 'framer-motion'
import { ArrowRight, Check, X } from 'lucide-react'

const ROWS = [
  { before: 'Stand in line at the admin office to report a broken AC', after: 'Report it from your phone; the AI sends it to Maintenance' },
  { before: 'Wait two days for someone to approve a room booking', after: 'Free slots are confirmed the moment you book' },
  { before: 'Hunt for past papers in random WhatsApp groups', after: 'Search by course, read in the app, ask about a question' },
  { before: 'Admins read every single post to catch spam', after: 'The AI publishes clean posts and holds back only the suspicious ones' },
]

/** The pitch in one glance: how campus services feel today vs with UniServe. */
export function BeforeAfter() {
  return (
    <section className="py-20">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mx-auto mb-12 max-w-2xl text-center"
        >
          <h2 className="mb-4 text-4xl font-bold text-[var(--text-primary)] md:text-5xl">Less paperwork. Less waiting.</h2>
          <p className="text-xl text-[var(--text-secondary)]">
            The same campus, without the queues and the forms.
          </p>
        </motion.div>

        <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)]">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-[var(--border-color)] bg-[var(--bg-tertiary)] px-6 py-3 text-sm font-semibold">
            <span className="text-[var(--text-tertiary)]">Today</span>
            <span />
            <span className="text-brand-primary">With UniServe</span>
          </div>
          {ROWS.map((r, i) => (
            <motion.div
              key={r.before}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              viewport={{ once: true }}
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-[var(--border-color)] px-6 py-4 last:border-b-0"
            >
              <span className="flex items-start gap-2 text-sm text-[var(--text-secondary)]">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" /> {r.before}
              </span>
              <ArrowRight className="h-4 w-4 text-[var(--text-tertiary)]" />
              <span className="flex items-start gap-2 text-sm font-medium text-[var(--text-primary)]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {r.after}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
