import { Bot } from 'lucide-react'
import { ModerationQueue } from '@/features/admin/ModerationQueue'

export function ContentReviewPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-2 text-3xl font-bold text-[var(--text-primary)]">
          <Bot className="h-7 w-7 text-brand-primary" /> AI approvals
        </h1>
        <p className="text-[var(--text-secondary)]">
          Clean submissions go live automatically. This is what the AI published in the last 7 days. Take down anything it
          got wrong; the student is told why.
        </p>
      </header>
      <ModerationQueue mode="auto" />
    </div>
  )
}
