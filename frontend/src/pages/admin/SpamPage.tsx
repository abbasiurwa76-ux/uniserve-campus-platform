import { ModerationQueue } from '@/features/admin/ModerationQueue'

export function SpamPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Held by AI</h1>
        <p className="text-[var(--text-secondary)]">
          The AI publishes clean complaints, papers, reviews, events, maintenance requests and ride posts by itself. These
          are the ones it held back (spam, abuse, gibberish or ads). Release false alarms, reject the rest.
        </p>
      </header>
      <ModerationQueue mode="spam" />
    </div>
  )
}
