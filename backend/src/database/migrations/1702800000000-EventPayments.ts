import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventPayments1702800000000 implements MigrationInterface {
  name = 'EventPayments1702800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "payment_status_enum" AS ENUM (
          'NOT_REQUIRED', 'PENDING', 'PAID', 'FAILED'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Extend registration status enum (Postgres ADD VALUE cannot run in a transaction block on older versions;
    // DO blocks with exception handling keep this idempotent)
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TYPE "event_registration_status_enum" ADD VALUE IF NOT EXISTS 'PAYMENT_PENDING';
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TYPE "event_registration_status_enum" ADD VALUE IF NOT EXISTS 'AWAITING_APPROVAL';
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      ALTER TABLE "campus_events"
        ADD COLUMN IF NOT EXISTS "is_paid" boolean DEFAULT false NOT NULL,
        ADD COLUMN IF NOT EXISTS "fee_amount" numeric(10,2) DEFAULT 0 NOT NULL,
        ADD COLUMN IF NOT EXISTS "raast_merchant_id" varchar(100)
    `);

    await queryRunner.query(`
      ALTER TABLE "event_registrations"
        ADD COLUMN IF NOT EXISTS "payment_status" "payment_status_enum" DEFAULT 'NOT_REQUIRED' NOT NULL,
        ADD COLUMN IF NOT EXISTS "raast_reference" varchar(100),
        ADD COLUMN IF NOT EXISTS "paid_at" timestamp,
        ADD COLUMN IF NOT EXISTS "amount_paid" numeric(10,2),
        ADD COLUMN IF NOT EXISTS "approved_by_id" uuid,
        ADD COLUMN IF NOT EXISTS "approved_at" timestamp
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "event_registrations"
          ADD CONSTRAINT "fk_event_registrations_approved_by"
          FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL;
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_event_registrations_payment_status"
        ON "event_registrations"("payment_status")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_event_registrations_payment_status"`,
    );

    await queryRunner.query(`
      ALTER TABLE "event_registrations"
        DROP CONSTRAINT IF EXISTS "fk_event_registrations_approved_by",
        DROP COLUMN IF EXISTS "approved_at",
        DROP COLUMN IF EXISTS "approved_by_id",
        DROP COLUMN IF EXISTS "amount_paid",
        DROP COLUMN IF EXISTS "paid_at",
        DROP COLUMN IF EXISTS "raast_reference",
        DROP COLUMN IF EXISTS "payment_status"
    `);

    await queryRunner.query(`
      ALTER TABLE "campus_events"
        DROP COLUMN IF EXISTS "raast_merchant_id",
        DROP COLUMN IF EXISTS "fee_amount",
        DROP COLUMN IF EXISTS "is_paid"
    `);

    await queryRunner.query(`DROP TYPE IF EXISTS "payment_status_enum"`);

    // Note: Postgres cannot easily remove enum values; PAYMENT_PENDING / AWAITING_APPROVAL remain.
  }
}
