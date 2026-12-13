import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

const faqs = [
  {
    question: 'How does the AI classification work?',
    answer:
      'Our AI uses natural language processing and machine learning to analyze your complaint text. It has been trained on thousands of previous complaints and can identify patterns to route your issue to the correct department with over 90% accuracy.',
  },
  {
    question: 'Can I track the status of my complaint?',
    answer:
      'Yes! You can track your complaint in real-time from your dashboard. You\'ll see status updates, assigned officers, comments, and receive notifications at every step. You can also view the complete timeline of actions taken.',
  },
  {
    question: 'How long does it take to resolve a complaint?',
    answer:
      'Resolution time depends on the priority level. URGENT issues are resolved within 24 hours, HIGH within 48 hours, MEDIUM within 72 hours, and LOW within 5 days. SLA tracking ensures timely responses.',
  },
  {
    question: 'What types of facilities can I book?',
    answer:
      'You can book various campus facilities including conference rooms, sports courts, auditoriums, computer labs, and study rooms. Each facility shows real-time availability and you\'ll receive instant confirmation.',
  },
  {
    question: 'Is my data secure?',
    answer:
      'Absolutely. We use industry-standard encryption for all data transmission and storage. Access is controlled through role-based permissions, and we comply with all data privacy regulations.',
  },
  {
    question: 'Can I reopen a resolved complaint?',
    answer:
      'Yes, if you\'re not satisfied with the resolution, you can reopen a complaint once. After reopening, it will be reassigned to an officer for review and further action.',
  },
]

function FAQItem({ question, answer, index }: { question: string; answer: string; index: number }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      viewport={{ once: true }}
      className="border border-[var(--border-color)] rounded-lg overflow-hidden"
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-6 text-left hover:bg-[var(--bg-secondary)] transition-colors"
      >
        <span className="font-semibold text-[var(--text-primary)] pr-8">{question}</span>
        <ChevronDown
          className={cn(
            'w-5 h-5 text-[var(--text-tertiary)] transition-transform shrink-0',
            isOpen && 'rotate-180'
          )}
        />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 text-[var(--text-secondary)]">{answer}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export function FAQ() {
  return (
    <section className="py-20 bg-[var(--bg-secondary)]">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-[var(--text-primary)] mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
            Got questions? We've got answers
          </p>
        </motion.div>

        <div className="max-w-3xl mx-auto space-y-4">
          {faqs.map((faq, index) => (
            <FAQItem key={faq.question} {...faq} index={index} />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          viewport={{ once: true }}
          className="text-center mt-12"
        >
          <p className="text-[var(--text-secondary)] mb-4">Still have questions?</p>
          <a
            href="mailto:support@uniserve.edu"
            className="text-brand-primary hover:text-brand-primary-dark font-medium"
          >
            Contact Support →
          </a>
        </motion.div>
      </div>
    </section>
  )
}
