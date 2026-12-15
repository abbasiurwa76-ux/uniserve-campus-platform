import { ModerationQueue } from '@/features/admin/ModerationQueue'

export function SpamPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Spam</h1>
        <p className="text-[var(--text-secondary)]">
          Content the AI flagged as spam. Mark false alarms as &ldquo;Not spam&rdquo; to publish them, or reject the rest.
        </p>
      </header>
      <ModerationQueue mode="spam" />
    </div>
  )
}
