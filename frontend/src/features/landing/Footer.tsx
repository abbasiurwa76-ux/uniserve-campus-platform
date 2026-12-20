import { Link } from 'react-router-dom'
import { Sparkles, GitBranch, Share2, Mail } from 'lucide-react'
import { APP_NAME } from '@/utils/constants'

/** Read once when the page loads. */
const currentYear = new Date().getFullYear()

export function Footer() {

  return (
    <footer className="bg-[var(--bg-secondary)] border-t border-[var(--border-color)] py-12">
      <div className="container-custom">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2 font-bold text-xl mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="text-[var(--text-primary)]">{APP_NAME}</span>
            </Link>
            <p className="text-[var(--text-secondary)] mb-4 max-w-sm">
              AI-powered campus services platform for modern universities. Streamline complaints,
              bookings, and communication.
            </p>
            <div className="flex gap-4">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-lg bg-[var(--bg-tertiary)] hover:bg-brand-primary/10 flex items-center justify-center text-[var(--text-secondary)] hover:text-brand-primary transition-colors"
              >
                <GitBranch className="w-5 h-5" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-lg bg-[var(--bg-tertiary)] hover:bg-brand-primary/10 flex items-center justify-center text-[var(--text-secondary)] hover:text-brand-primary transition-colors"
              >
                <Share2 className="w-5 h-5" />
              </a>
              <a
                href="mailto:support@uniserve.edu"
                className="w-10 h-10 rounded-lg bg-[var(--bg-tertiary)] hover:bg-brand-primary/10 flex items-center justify-center text-[var(--text-secondary)] hover:text-brand-primary transition-colors"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <a href="#features" className="text-[var(--text-secondary)] hover:text-brand-primary transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="text-[var(--text-secondary)] hover:text-brand-primary transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#ai-demo" className="text-[var(--text-secondary)] hover:text-brand-primary transition-colors">
                  AI Demo
                </a>
              </li>
              <li>
                <a href="#faq" className="text-[var(--text-secondary)] hover:text-brand-primary transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">Legal</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/privacy" className="text-[var(--text-secondary)] hover:text-brand-primary transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-[var(--text-secondary)] hover:text-brand-primary transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/cookies" className="text-[var(--text-secondary)] hover:text-brand-primary transition-colors">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <a
                  href="mailto:support@uniserve.edu"
                  className="text-[var(--text-secondary)] hover:text-brand-primary transition-colors"
                >
                  Contact Us
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-[var(--border-color)] flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-[var(--text-tertiary)]">
            © {currentYear} UniServe. All rights reserved. Built with ❤️ for Air University
            Islamabad.
          </p>
          <p className="text-xs text-[var(--text-tertiary)]">
            Full Stack Web Development Lab (CS-301L) - Final Project
          </p>
        </div>
      </div>
    </footer>
  )
}
