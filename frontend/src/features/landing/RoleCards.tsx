import { motion } from 'framer-motion'
import { GraduationCap, Shield, Users } from 'lucide-react'
import { Card } from '@/components/ui/Card'

const roles = [
  {
    icon: GraduationCap,
    title: 'Students',
    features: [
      'Submit complaints with AI routing',
      'Book facilities easily',
      'Track request status in real-time',
      'Report maintenance issues',
      'Access campus events',
    ],
    color: 'from-blue-500 to-cyan-600',
  },
  {
    icon: Shield,
    title: 'Officers',
    features: [
      'Manage assigned complaints',
      'Approve/reject booking requests',
      'Internal notes and collaboration',
      'SLA countdown tracking',
      'Department analytics',
    ],
    color: 'from-violet-500 to-purple-600',
  },
  {
    icon: Users,
    title: 'Administrators',
    features: [
      'Full system oversight',
      'User and department management',
      'AI triage queue control',
      'Performance analytics',
      'Audit logs and reports',
    ],
    color: 'from-orange-500 to-red-600',
  },
]

export function RoleCards() {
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
            Built for Everyone
          </h2>
          <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
            Tailored experiences for every role in your campus community
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {roles.map((role, index) => (
            <motion.div
              key={role.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.15 }}
              viewport={{ once: true }}
            >
              <Card className="h-full text-center hover:scale-105 transition-transform duration-300">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${role.color} flex items-center justify-center mx-auto mb-4`}>
                  <role.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-[var(--text-primary)] mb-4">
                  {role.title}
                </h3>
                <ul className="space-y-3 text-left">
                  {role.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-[var(--text-secondary)]">
                      <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0 mt-0.5">
                        <svg className="w-3 h-3 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
