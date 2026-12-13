import { MigrationInterface, QueryRunner } from 'typeorm';

export class ModerationAndEvents1702700000000 implements MigrationInterface {
  name = 'ModerationAndEvents1702700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "moderation_status_enum" AS ENUM (
          'PENDING', 'AI_APPROVED', 'SPAM', 'APPROVED', 'REJECTED'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "venue_type_enum" AS ENUM ('UNIVERSITY', 'CITY');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // past_papers moderation + nullable file_url
    await queryRunner.query(`
      ALTER TABLE "past_papers"
        ALTER COLUMN "file_url" DROP NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "past_papers"
        ADD COLUMN IF NOT EXISTS "moderation_status" "moderation_status_enum" DEFAULT 'PENDING' NOT NULL,
        ADD COLUMN IF NOT EXISTS "ai_spam_score" double precision,
        ADD COLUMN IF NOT EXISTS "ai_review_note" text,
        ADD COLUMN IF NOT EXISTS "reviewed_by_id" uuid,
        ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp,
        ADD COLUMN IF NOT EXISTS "rejection_reason" text
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "past_papers"
          ADD CONSTRAINT "fk_past_papers_reviewed_by"
          FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL;
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_past_papers_moderation_status"
        ON "past_papers"("moderation_status")
    `);

    // teacher_reviews moderation
    await queryRunner.query(`
      ALTER TABLE "teacher_reviews"
        ADD COLUMN IF NOT EXISTS "moderation_status" "moderation_status_enum" DEFAULT 'PENDING' NOT NULL,
        ADD COLUMN IF NOT EXISTS "ai_spam_score" double precision,
        ADD COLUMN IF NOT EXISTS "ai_review_note" text,
        ADD COLUMN IF NOT EXISTS "reviewed_by_id" uuid,
        ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp,
        ADD COLUMN IF NOT EXISTS "rejection_reason" text
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "teacher_reviews"
          ADD CONSTRAINT "fk_teacher_reviews_reviewed_by"
          FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL;
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_teacher_reviews_moderation_status"
        ON "teacher_reviews"("moderation_status")
    `);

    // maintenance_requests moderation
    await queryRunner.query(`
      ALTER TABLE "maintenance_requests"
        ADD COLUMN IF NOT EXISTS "moderation_status" "moderation_status_enum" DEFAULT 'PENDING' NOT NULL,
        ADD COLUMN IF NOT EXISTS "ai_spam_score" double precision,
        ADD COLUMN IF NOT EXISTS "ai_review_note" text,
        ADD COLUMN IF NOT EXISTS "reviewed_by_id" uuid,
        ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp,
        ADD COLUMN IF NOT EXISTS "rejection_reason" text
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "maintenance_requests"
          ADD CONSTRAINT "fk_maintenance_requests_reviewed_by"
          FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL;
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_maintenance_requests_moderation_status"
        ON "maintenance_requests"("moderation_status")
    `);

    // campus_events: city, venue_type, moderation
    await queryRunner.query(`
      ALTER TABLE "campus_events"
        ADD COLUMN IF NOT EXISTS "city" varchar(100) DEFAULT 'Islamabad' NOT NULL,
        ADD COLUMN IF NOT EXISTS "venue_type" "venue_type_enum" DEFAULT 'UNIVERSITY' NOT NULL,
        ADD COLUMN IF NOT EXISTS "moderation_status" "moderation_status_enum" DEFAULT 'PENDING' NOT NULL,
        ADD COLUMN IF NOT EXISTS "ai_spam_score" double precision,
        ADD COLUMN IF NOT EXISTS "ai_review_note" text,
        ADD COLUMN IF NOT EXISTS "reviewed_by_id" uuid,
        ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp,
        ADD COLUMN IF NOT EXISTS "rejection_reason" text
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "campus_events"
          ADD CONSTRAINT "fk_campus_events_reviewed_by"
          FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL;
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_campus_events_moderation_status"
        ON "campus_events"("moderation_status")
    `);

    // event_registrations barcode
    await queryRunner.query(`
      ALTER TABLE "event_registrations"
        ADD COLUMN IF NOT EXISTS "barcode" varchar(64)
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "idx_event_registrations_barcode"
        ON "event_registrations"("barcode")
        WHERE "barcode" IS NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_event_registrations_barcode"`,
    );
    await queryRunner.query(
      `ALTER TABLE "event_registrations" DROP COLUMN IF EXISTS "barcode"`,
    );

    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_campus_events_moderation_status"`,
    );
    await queryRunner.query(`
      ALTER TABLE "campus_events"
        DROP CONSTRAINT IF EXISTS "fk_campus_events_reviewed_by",
        DROP COLUMN IF EXISTS "rejection_reason",
        DROP COLUMN IF EXISTS "reviewed_at",
        DROP COLUMN IF EXISTS "reviewed_by_id",
        DROP COLUMN IF EXISTS "ai_review_note",
        DROP COLUMN IF EXISTS "ai_spam_score",
        DROP COLUMN IF EXISTS "moderation_status",
        DROP COLUMN IF EXISTS "venue_type",
        DROP COLUMN IF EXISTS "city"
    `);

    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_maintenance_requests_moderation_status"`,
    );
    await queryRunner.query(`
      ALTER TABLE "maintenance_requests"
        DROP CONSTRAINT IF EXISTS "fk_maintenance_requests_reviewed_by",
        DROP COLUMN IF EXISTS "rejection_reason",
        DROP COLUMN IF EXISTS "reviewed_at",
        DROP COLUMN IF EXISTS "reviewed_by_id",
        DROP COLUMN IF EXISTS "ai_review_note",
        DROP COLUMN IF EXISTS "ai_spam_score",
        DROP COLUMN IF EXISTS "moderation_status"
    `);

    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_teacher_reviews_moderation_status"`,
    );
    await queryRunner.query(`
      ALTER TABLE "teacher_reviews"
        DROP CONSTRAINT IF EXISTS "fk_teacher_reviews_reviewed_by",
        DROP COLUMN IF EXISTS "rejection_reason",
        DROP COLUMN IF EXISTS "reviewed_at",
        DROP COLUMN IF EXISTS "reviewed_by_id",
        DROP COLUMN IF EXISTS "ai_review_note",
        DROP COLUMN IF EXISTS "ai_spam_score",
        DROP COLUMN IF EXISTS "moderation_status"
    `);

    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_past_papers_moderation_status"`,
    );
    await queryRunner.query(`
      ALTER TABLE "past_papers"
        DROP CONSTRAINT IF EXISTS "fk_past_papers_reviewed_by",
        DROP COLUMN IF EXISTS "rejection_reason",
        DROP COLUMN IF EXISTS "reviewed_at",
        DROP COLUMN IF EXISTS "reviewed_by_id",
        DROP COLUMN IF EXISTS "ai_review_note",
        DROP COLUMN IF EXISTS "ai_spam_score",
        DROP COLUMN IF EXISTS "moderation_status"
    `);
    await queryRunner.query(`
      ALTER TABLE "past_papers"
        ALTER COLUMN "file_url" SET NOT NULL
    `);

    await queryRunner.query(`DROP TYPE IF EXISTS "venue_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "moderation_status_enum"`);
  }
}
