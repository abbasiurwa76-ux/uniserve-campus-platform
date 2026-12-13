import { motion } from 'framer-motion'
import { FileText, Brain, Users, CheckCircle } from 'lucide-react'

const steps = [
  {
    icon: FileText,
    title: 'Submit Your Request',
    description:
      'Fill out a simple form to submit a complaint or book a facility. Upload images or documents as needed.',
  },
  {
    icon: Brain,
    title: 'AI Classification',
    description:
      'Our AI analyzes your request and automatically routes it to the appropriate department with high accuracy.',
  },
  {
    icon: Users,
    title: 'Officer Assignment',
    description:
      'A dedicated officer receives and reviews your request. You can track progress in real-time.',
  },
  {
    icon: CheckCircle,
    title: 'Resolution & Feedback',
    description:
      'Once resolved, you receive a notification. Share your feedback to help us improve our services.',
  },
]

export function HowItWorks() {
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
            How It Works
          </h2>
          <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
            Get your issues resolved in four simple steps
          </p>
        </motion.div>

        <div className="relative max-w-5xl mx-auto">
          {/* Connection line (desktop only) */}
          <div className="hidden lg:block absolute top-16 left-0 right-0 h-0.5 bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-accent" />

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.15 }}
                viewport={{ once: true }}
                className="relative"
              >
                {/* Step number */}
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 w-8 h-8 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary text-white flex items-center justify-center font-bold text-sm shadow-lg">
                  {index + 1}
                </div>

                <div className="relative bg-[var(--bg-primary)] rounded-xl p-6 border border-[var(--border-color)] shadow-sm text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-primary/20 to-brand-secondary/20 flex items-center justify-center mx-auto mb-4">
                    <step.icon className="w-8 h-8 text-brand-primary" />
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)]">{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
