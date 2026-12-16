import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Bot, CheckCircle2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { HeroPreview } from './HeroPreview'

const PROOF = [
  'Complaints routed to the right office automatically',
  'Bookings, papers and posts approved in seconds',
  'Admins only see what actually needs a person',
]

export function Hero() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden pb-16 pt-24">
      {/* Background gradient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-48 top-1/4 h-96 w-96 rounded-full bg-brand-primary/20 blur-3xl" />
        <div className="absolute -right-48 bottom-1/4 h-96 w-96 rounded-full bg-brand-secondary/20 blur-3xl" />
      </div>

      <div className="container-custom relative z-10">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          {/* Left: pitch */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center lg:text-left"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-4 py-2 text-brand-primary"
            >
              <Bot className="h-4 w-4" />
              <span className="text-sm font-medium">One app for every campus service, run by AI</span>
            </motion.div>

            <h1 className="mb-6 text-5xl font-bold leading-tight text-[var(--text-primary)] md:text-6xl">
              Campus requests,
              <br />
              <span className="bg-gradient-to-r from-brand-primary to-brand-secondary bg-clip-text text-transparent">
                sorted in seconds.
              </span>
            </h1>

            <p className="mx-auto mb-6 max-w-xl text-lg text-[var(--text-secondary)] lg:mx-0">
              No more queues at the admin office, lost complaint forms or WhatsApp groups for bus timings. Students report
              issues, book rooms, share past papers, buy event tickets and find rides in one place. Our AI checks every
              request and approves the clean ones on the spot.
            </p>

            <ul className="mx-auto mb-8 max-w-xl space-y-2 text-left lg:mx-0">
              {PROOF.map((p) => (
                <li key={p} className="flex items-start gap-2 text-[var(--text-secondary)]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col justify-center gap-4 sm:flex-row lg:justify-start">
              <Link to="/register">
                <Button variant="primary" size="lg">
                  Create your free account
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <a href="#ai-demo">
                <Button variant="secondary" size="lg">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Try the AI yourself
                </Button>
              </a>
            </div>

            <p className="mt-6 text-sm text-[var(--text-tertiary)]">
              For students, faculty, department officers and admins. Sign in with your university email.
            </p>
          </motion.div>

          {/* Right: product preview */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mx-auto w-full max-w-lg"
          >
            <HeroPreview />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
