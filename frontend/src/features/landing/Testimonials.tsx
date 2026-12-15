import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { Card } from '@/components/ui/Card'

const testimonials = [
  {
    name: 'Sarah Ahmed',
    role: 'Computer Science Student',
    content:
      'UniServe made reporting lab issues so much easier. The AI routing is incredibly accurate and I love getting real-time updates on my complaints.',
    rating: 5,
  },
  {
    name: 'Dr. Muhammad Khan',
    role: 'Faculty Member',
    content:
      'Booking facilities used to be a hassle. Now I can reserve conference rooms in seconds and get instant confirmation. Game changer!',
    rating: 5,
  },
  {
    name: 'Ali Hassan',
    role: 'IT Officer',
    content:
      'The officer dashboard is intuitive and powerful. SLA tracking helps us prioritize effectively, and internal notes make collaboration seamless.',
    rating: 5,
  },
]

export function Testimonials() {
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
            Loved by Our Community
          </h2>
          <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
            See what students, faculty, and staff are saying about UniServe
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.15 }}
              viewport={{ once: true }}
            >
              <Card className="h-full">
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-[var(--text-secondary)] mb-6 italic">
                  "{testimonial.content}"
                </p>
                <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-color)]">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {testimonial.name}
                    </p>
                    <p className="text-sm text-[var(--text-tertiary)]">{testimonial.role}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
