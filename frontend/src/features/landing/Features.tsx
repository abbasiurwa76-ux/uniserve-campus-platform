import { motion } from 'framer-motion'
import { Brain, Calendar, BookOpen, Bus, Ticket, ClipboardList } from 'lucide-react'
import { Card } from '@/components/ui/Card'

const features = [
  {
    icon: Brain,
    title: 'Complaints that find their owner',
    description:
      'Describe the problem in plain words. The AI reads it, picks the right department and flags duplicates, so nothing sits in the wrong inbox.',
    color: 'from-violet-500 to-purple-600',
  },
  {
    icon: Calendar,
    title: 'Book a room in three taps',
    description:
      'See which labs, halls and courts are free on a calendar. Free slots are confirmed instantly; clashes are blocked before they happen.',
    color: 'from-yellow-500 to-orange-600',
  },
  {
    icon: BookOpen,
    title: 'Past papers, shared properly',
    description:
      'Snap a paper with your phone camera, read it in the app, download it and discuss questions with classmates.',
    color: 'from-green-500 to-emerald-600',
  },
  {
    icon: Ticket,
    title: 'Event tickets with Raast',
    description:
      'Book seats, pay by Raast QR and get an entry slip. Organisers see live seat counts and the attendee list.',
    color: 'from-blue-500 to-cyan-600',
  },
  {
    icon: Bus,
    title: 'Buses and ride sharing',
    description:
      'Every university bus route with stop times, plus a ride board where students share seats for the daily commute.',
    color: 'from-pink-500 to-rose-600',
  },
  {
    icon: ClipboardList,
    title: 'Duties for every officer',
    description:
      'Admins and faculty hand tasks to department officers, who see them on their dashboard and report back when done.',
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
            Everything campus life needs
          </h2>
          <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
            Six services students use every week, finally in one place instead of six offices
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
