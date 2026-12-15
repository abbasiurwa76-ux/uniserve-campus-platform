import { motion } from 'framer-motion'
import { Brain, Zap, Shield, Clock, Bell, BarChart3 } from 'lucide-react'
import { Card } from '@/components/ui/Card'

const features = [
  {
    icon: Brain,
    title: 'AI-Powered Routing',
    description:
      'Intelligent complaint classification with 90%+ accuracy. AI automatically routes issues to the right department.',
    color: 'from-violet-500 to-purple-600',
  },
  {
    icon: Zap,
    title: 'Lightning Fast',
    description:
      'Submit complaints and book facilities in seconds. Real-time updates keep you informed every step of the way.',
    color: 'from-yellow-500 to-orange-600',
  },
  {
    icon: Shield,
    title: 'Secure & Private',
    description:
      'Your data is protected with industry-standard encryption. Role-based access ensures information privacy.',
    color: 'from-green-500 to-emerald-600',
  },
  {
    icon: Clock,
    title: 'SLA Tracking',
    description:
      'Automatic SLA monitoring ensures timely responses. Never miss a deadline with smart deadline tracking.',
    color: 'from-blue-500 to-cyan-600',
  },
  {
    icon: Bell,
    title: 'Real-time Notifications',
    description:
      'Get instant updates on your complaints and bookings. Stay informed with smart notification system.',
    color: 'from-pink-500 to-rose-600',
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description:
      'Comprehensive insights for administrators. Track performance metrics and identify trends.',
    color: 'from-indigo-500 to-blue-600',
  },
]

export function Features() {
  return (
    <section className="py-20">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-[var(--text-primary)] mb-4">
            Everything You Need
          </h2>
          <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
            Powerful features designed to streamline campus services and improve communication
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              viewport={{ once: true }}
            >
              <Card className="h-full hover:scale-105 transition-transform duration-300">
                <div
                  className={`w-12 h-12 rounded-lg bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4`}
                >
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
                  {feature.title}
                </h3>
                <p className="text-[var(--text-secondary)]">{feature.description}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
