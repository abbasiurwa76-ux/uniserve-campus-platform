import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { APP_NAME, APP_TAGLINE } from '@/utils/constants'

export function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background gradient orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-48 w-96 h-96 bg-brand-primary/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-brand-secondary/20 rounded-full blur-3xl" />
      </div>

      <div className="container-custom relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left: Text Content */}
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-primary/10 text-brand-primary mb-6"
            >
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium">AI-Powered Campus Services</span>
            </motion.div>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-[var(--text-primary)] mb-6 leading-tight">
              Your Campus,
              <br />
              <span className="bg-gradient-to-r from-brand-primary to-brand-secondary bg-clip-text text-transparent">
                Simplified
              </span>
            </h1>

            <p className="text-xl text-[var(--text-secondary)] mb-8 max-w-2xl">
              {APP_TAGLINE}. Submit complaints, book facilities, and track everything in one place
              with intelligent AI routing.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link to="/register">
                <Button variant="primary" size="lg">
                  Get Started Free
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <a href="#ai-demo">
                <Button variant="secondary" size="lg">
                  Try AI Demo
                </Button>
              </a>
            </div>

            {/* Trust indicators */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-12 flex flex-wrap items-center gap-8 justify-center lg:justify-start text-sm text-[var(--text-tertiary)]"
            >
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span>90%+ AI Accuracy</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                <span>Real-time Updates</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-violet-500" />
                <span>24/7 Available</span>
              </div>
            </motion.div>
          </motion.div>

          {/* Right: Animated Mockup */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative"
          >
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-[var(--border-color)] bg-[var(--bg-primary)]">
              {/* Mock browser chrome */}
              <div className="bg-[var(--bg-tertiary)] px-4 py-3 flex items-center gap-2 border-b border-[var(--border-color)]">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <div className="flex-1 ml-4 bg-[var(--bg-secondary)] rounded px-3 py-1 text-xs text-[var(--text-tertiary)]">
                  uniserve.edu/dashboard
                </div>
              </div>

              {/* Mock dashboard content */}
              <div className="p-6 space-y-4">
                <motion.div
                  animate={{ scale: [1, 1.02, 1] }}
                  transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
                  className="p-4 rounded-lg bg-gradient-to-r from-blue-50 to-violet-50 dark:from-blue-900/20 dark:to-violet-900/20 border border-blue-200 dark:border-blue-800"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-brand-primary/20 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-brand-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="h-3 bg-[var(--text-primary)]/20 rounded w-32 mb-1" />
                      <div className="h-2 bg-[var(--text-primary)]/10 rounded w-24" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 bg-[var(--text-primary)]/10 rounded w-full" />
                    <div className="h-2 bg-[var(--text-primary)]/10 rounded w-3/4" />
                  </div>
                </motion.div>

                <div className="grid grid-cols-3 gap-3">
                  {[1, 2, 3].map((i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 + i * 0.1 }}
                      className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)]"
                    >
                      <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 mb-2" />
                      <div className="h-2 bg-[var(--text-primary)]/10 rounded w-3/4" />
                    </motion.div>
                  ))}
                </div>

                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.6 + i * 0.1 }}
                      className="p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500/20 to-blue-500/20" />
                      <div className="flex-1 space-y-1">
                        <div className="h-2 bg-[var(--text-primary)]/20 rounded w-3/4" />
                        <div className="h-2 bg-[var(--text-primary)]/10 rounded w-1/2" />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {/* Floating elements */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="absolute -top-4 -right-4 w-20 h-20 rounded-2xl bg-gradient-to-br from-green-400 to-green-600 shadow-lg flex items-center justify-center text-white font-bold"
            >
              AI
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
