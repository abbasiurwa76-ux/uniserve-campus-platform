import { useState } from 'react'
import { motion } from 'framer-motion'
import { Brain, Sparkles, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { Card } from '@/components/ui/Card'
import { aiApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import type { ClassificationResult } from '@/types'

const exampleComplaints = [
  {
    title: 'WiFi Not Working',
    description: 'Internet connection keeps dropping in the computer lab. Unable to access online resources.',
  },
  {
    title: 'Broken Air Conditioner',
    description: 'AC unit in room 203 is not cooling properly. Temperature is very high.',
  },
  {
    title: 'Lost Student ID Card',
    description: 'I lost my student ID card in the library yesterday. Need assistance with replacement.',
  },
]

export function AIShowcase() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<ClassificationResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleClassify = async () => {
    if (!title.trim() || !description.trim()) {
      setError('Please provide both title and description')
      return
    }

    setIsLoading(true)
    setError(null)
    setResult(null)

    try {
      const classification = await aiApi.classify({ title, description })
      setResult(classification)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setIsLoading(false)
    }
  }

  const loadExample = (example: typeof exampleComplaints[0]) => {
    setTitle(example.title)
    setDescription(example.description)
    setResult(null)
    setError(null)
  }

  return (
    <section className="py-20">
      <div className="container-custom">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-violet-500/10 to-purple-500/10 text-violet-600 dark:text-violet-400 mb-4">
            <Brain className="w-4 h-4" />
            <span className="text-sm font-medium">Try Our AI</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-[var(--text-primary)] mb-4">
            See AI in Action
          </h2>
          <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
            Type a sample complaint and watch our AI classify it to the right department in real-time
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Input Side */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <Card className="h-full">
                <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
                  Enter Your Complaint
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Brief summary of the issue"
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1">
                      Description
                    </label>
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Detailed description of your complaint..."
                      rows={5}
                    />
                  </div>

                  <Button
                    onClick={handleClassify}
                    loading={isLoading}
                    variant="primary"
                    className="w-full"
                  >
                    <Brain className="mr-2 w-5 h-5" />
                    Classify with AI
                  </Button>

                  {error && (
                    <p className="text-sm text-red-500 text-center">{error}</p>
                  )}

                  <div className="pt-4 border-t border-[var(--border-color)]">
                    <p className="text-xs text-[var(--text-tertiary)] mb-2">
                      Try an example:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {exampleComplaints.map((example, index) => (
                        <button
                          key={index}
                          onClick={() => loadExample(example)}
                          className="text-xs px-3 py-1.5 rounded-full bg-[var(--bg-tertiary)] hover:bg-brand-primary/10 text-[var(--text-secondary)] hover:text-brand-primary transition-colors"
                        >
                          {example.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* Result Side */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <Card className="h-full bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-900/10 dark:to-purple-900/10 border-violet-200 dark:border-violet-800">
                <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-violet-600" />
                  AI Classification Result
                </h3>

                {!result ? (
                  <div className="flex flex-col items-center justify-center h-64 text-center">
                    <Brain className="w-16 h-16 text-gray-300 dark:text-gray-700 mb-4" />
                    <p className="text-[var(--text-secondary)]">
                      Enter a complaint and click "Classify with AI" to see the magic happen
                    </p>
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-6"
                  >
                    {/* Department */}
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                        Suggested Department
                      </label>
                      <div className="text-2xl font-bold text-violet-600 dark:text-violet-400 flex items-center gap-2">
                        <ArrowRight className="w-6 h-6" />
                        {result.department}
                      </div>
                    </div>

                    {/* Confidence */}
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                        Confidence Score
                      </label>
                      <div className="relative">
                        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${result.confidence * 100}%` }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                            className="h-full bg-gradient-to-r from-violet-500 to-purple-600 flex items-center justify-end pr-3"
                          >
                            <span className="text-sm font-bold text-white">
                              {(result.confidence * 100).toFixed(1)}%
                            </span>
                          </motion.div>
                        </div>
                      </div>
                    </div>

                    {/* Priority */}
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                        Suggested Priority
                      </label>
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                          result.priority === 'URGENT'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                            : result.priority === 'HIGH'
                            ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                            : result.priority === 'MEDIUM'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                            : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
                        }`}
                      >
                        {result.priority}
                      </span>
                    </div>

                    <div className="pt-4 border-t border-violet-200 dark:border-violet-800">
                      <p className="text-xs text-[var(--text-tertiary)]">
                        💡 This classification is powered by our trained AI model with 90%+
                        accuracy
                      </p>
                    </div>
                  </motion.div>
                )}
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
