import { MigrationInterface, QueryRunner } from 'typeorm';

const TABLES = [
  'past_papers',
  'teacher_reviews',
  'maintenance_requests',
  'campus_events',
  'ride_posts',
];

/**
 * Submissions now go live as soon as the AI finds nothing wrong. Anything the
 * AI had already cleared ("AI_APPROVED") under the old two-step flow is
 * published the same way, so admins only have the Spam queue left to check.
 */
export class AutoApproveAiBacklog1703200000001 implements MigrationInterface {
  name = 'AutoApproveAiBacklog1703200000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of TABLES) {
      await queryRunner.query(`
        UPDATE "${table}"
        SET "moderation_status" = 'APPROVED',
            "reviewed_at" = COALESCE("reviewed_at", now()),
            "ai_review_note" = 'Auto-approved by AI: ' || COALESCE("ai_review_note", 'no spam signals')
        WHERE "moderation_status" = 'AI_APPROVED'
      `);
    }
  }

  public async down(): Promise<void> {
    // Data-only change; the previous AI_APPROVED state is not restored.
  }
}
