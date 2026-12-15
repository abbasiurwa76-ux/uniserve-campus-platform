import { ModerationQueue } from '@/features/admin/ModerationQueue'

export function ContentReviewPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Content Review</h1>
        <p className="text-[var(--text-secondary)]">
          Student uploads and posts wait here until you approve them. Open papers and events to check them first.
        </p>
      </header>
      <ModerationQueue mode="review" />
    </div>
  )
}
