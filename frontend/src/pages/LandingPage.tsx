import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import {
  ArrowRight,
  Sparkles,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Hero } from '@/features/landing/Hero'
import { AnimatedStats } from '@/features/landing/AnimatedStats'
import { Features } from '@/features/landing/Features'
import { BeforeAfter } from '@/features/landing/BeforeAfter'
import { HowItWorks } from '@/features/landing/HowItWorks'
import { AIShowcase } from '@/features/landing/AIShowcase'
import { RoleCards } from '@/features/landing/RoleCards'
import { Testimonials } from '@/features/landing/Testimonials'
import { FAQ } from '@/features/landing/FAQ'
import { Footer } from '@/features/landing/Footer'
import { APP_NAME } from '@/utils/constants'
import { cn } from '@/lib/cn'

export function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { scrollY } = useScroll()
  
  const navOpacity = useTransform(scrollY, [0, 100], [0.7, 1])
  const navBlur = useTransform(scrollY, [0, 100], [0, 12])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
      setMobileMenuOpen(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--bg-primary)] via-[var(--bg-secondary)] to-[var(--bg-primary)]">
      {/* Sticky Navigation */}
      <motion.nav
        style={{
          opacity: navOpacity,
          backdropFilter: `blur(${navBlur}px)`,
          WebkitBackdropFilter: `blur(${navBlur}px)`,
        }}
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
          isScrolled
            ? 'glass shadow-lg border-b border-[var(--glass-border)]'
            : 'bg-transparent'
        )}
      >
        <div className="container-custom">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 font-bold text-xl">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="text-[var(--text-primary)]">{APP_NAME}</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <button
                onClick={() => scrollToSection('features')}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Features
              </button>
              <button
                onClick={() => scrollToSection('how-it-works')}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                How it works
              </button>
              <button
                onClick={() => scrollToSection('ai-demo')}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                AI Demo
              </button>
              <button
                onClick={() => scrollToSection('faq')}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                FAQ
              </button>
            </div>

            {/* Actions */}
            <div className="hidden md:flex items-center gap-4">
              <ThemeToggle />
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <div className="flex md:hidden items-center gap-2">
              <ThemeToggle />
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-[var(--text-primary)]"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-[var(--border-color)] py-4"
            >
              <div className="flex flex-col gap-4">
                <button
                  onClick={() => scrollToSection('features')}
                  className="text-left text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Features
                </button>
                <button
                  onClick={() => scrollToSection('how-it-works')}
                  className="text-left text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  How it works
                </button>
                <button
                  onClick={() => scrollToSection('ai-demo')}
                  className="text-left text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  AI Demo
                </button>
                <button
                  onClick={() => scrollToSection('faq')}
                  className="text-left text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  FAQ
                </button>
                <div className="flex flex-col gap-2 pt-4 border-t border-[var(--border-color)]">
                  <Link to="/login" className="w-full">
                    <Button variant="ghost" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" className="w-full">
                    <Button variant="primary" className="w-full">
                      Get Started
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </motion.nav>

      {/* Hero Section */}
      <Hero />

      {/* Animated Stats */}
      <AnimatedStats />

      {/* Before / after */}
      <BeforeAfter />

      {/* Features Grid */}
      <section id="features">
        <Features />
      </section>

      {/* How It Works */}
      <section id="how-it-works">
        <HowItWorks />
      </section>

      {/* AI Showcase */}
      <section id="ai-demo">
        <AIShowcase />
      </section>

      {/* Role Cards */}
      <RoleCards />

      {/* Testimonials */}
      <Testimonials />

      {/* FAQ */}
      <section id="faq">
        <FAQ />
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-gradient-to-r from-brand-primary to-brand-secondary">
        <div className="container-custom text-center text-white">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold mb-4">Your next request could take seconds.</h2>
            <p className="text-xl mb-8 opacity-90">
              Create an account with your university email and try it today. It is free for students and staff.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register">
                <Button
                  variant="secondary"
                  size="lg"
                  className="bg-white text-brand-primary hover:bg-gray-100"
                >
                  Create Account
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <button
                onClick={() => scrollToSection('features')}
                className="btn btn-ghost text-white border-2 border-white/30 hover:bg-white/10"
              >
                Learn More
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <Footer />

      {/* Scroll to top button */}
      {isScrolled && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-8 right-8 w-12 h-12 rounded-full bg-brand-primary text-white shadow-lg hover:bg-brand-primary-dark transition-colors flex items-center justify-center z-40"
        >
          <ChevronDown className="w-6 h-6 rotate-180" />
        </motion.button>
      )}
    </div>
  )
}
