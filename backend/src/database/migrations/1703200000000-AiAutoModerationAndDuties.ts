import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * - Complaints get the same AI spam screen as other submissions.
 * - Bookings keep the AI's reason for auto-confirming or holding them.
 * - Officer duties: admins and faculty assign tasks to department officers.
 */
export class AiAutoModerationAndDuties1703200000000 implements MigrationInterface {
  name = 'AiAutoModerationAndDuties1703200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "moderation_status" "moderation_status_enum" NOT NULL DEFAULT 'APPROVED'`,
    );
    await queryRunner.query(
      `ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "ai_spam_score" double precision`,
    );
    await queryRunner.query(
      `ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "ai_review_note" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "reviewed_by_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "reviewed_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "rejection_reason" text`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_complaints_moderation" ON "complaints" ("moderation_status")`,
    );

    await queryRunner.query(
      `ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "ai_review_note" text`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "officer_duties" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "title" varchar(150) NOT NULL,
        "details" text,
        "priority" varchar(10) NOT NULL DEFAULT 'MEDIUM'
          CHECK ("priority" IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
        "due_at" TIMESTAMP,
        "status" varchar(15) NOT NULL DEFAULT 'ASSIGNED'
          CHECK ("status" IN ('ASSIGNED', 'IN_PROGRESS', 'DONE', 'CANCELLED')),
        "assigned_to_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "assigned_by_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "officer_note" text,
        "started_at" TIMESTAMP,
        "completed_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_duties_assignee" ON "officer_duties" ("assigned_to_id", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_duties_assigner" ON "officer_duties" ("assigned_by_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "officer_duties"`);
    await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN IF EXISTS "ai_review_note"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_complaints_moderation"`);
    for (const col of [
      'rejection_reason',
      'reviewed_at',
      'reviewed_by_id',
      'ai_review_note',
      'ai_spam_score',
      'moderation_status',
    ]) {
      await queryRunner.query(`ALTER TABLE "complaints" DROP COLUMN IF EXISTS "${col}"`);
    }
  }
}
