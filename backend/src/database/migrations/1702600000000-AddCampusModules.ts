import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCampusModules1702600000000 implements MigrationInterface {
  name = 'AddCampusModules1702600000000';

  // ALTER TYPE ... ADD VALUE cannot run inside a transaction on older Postgres
  transaction = false;

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Fix complaint_status_enum: add REJECTED / REOPENED if missing
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_enum e
          JOIN pg_type t ON e.enumtypid = t.oid
          WHERE t.typname = 'complaint_status_enum' AND e.enumlabel = 'REJECTED'
        ) THEN
          ALTER TYPE "complaint_status_enum" ADD VALUE 'REJECTED';
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_enum e
          JOIN pg_type t ON e.enumtypid = t.oid
          WHERE t.typname = 'complaint_status_enum' AND e.enumlabel = 'REOPENED'
        ) THEN
          ALTER TYPE "complaint_status_enum" ADD VALUE 'REOPENED';
        END IF;
      END $$;
    `);

    // Fix complaint_comments: add is_internal if missing
    await queryRunner.query(`
      ALTER TABLE "complaint_comments"
        ADD COLUMN IF NOT EXISTS "is_internal" boolean DEFAULT false NOT NULL
    `);

    // Event status enums
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "event_status_enum" AS ENUM ('UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "event_registration_status_enum" AS ENUM ('REGISTERED', 'WAITLISTED', 'CANCELLED');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // past_papers
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "past_papers" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "title" varchar(200) NOT NULL,
        "course_code" varchar(50) NOT NULL,
        "course_name" varchar(200) NOT NULL,
        "semester" varchar(50) NOT NULL,
        "year" int NOT NULL,
        "department_id" uuid,
        "file_url" varchar(500) NOT NULL,
        "uploaded_by_id" uuid NOT NULL,
        "description" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_past_papers_department" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_past_papers_uploaded_by" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_past_papers_course_code" ON "past_papers"("course_code")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_past_papers_semester_year" ON "past_papers"("semester", "year")
    `);

    // teacher_reviews
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "teacher_reviews" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "teacher_name" varchar(100) NOT NULL,
        "department" varchar(100) NOT NULL,
        "course_code" varchar(50),
        "rating" int NOT NULL,
        "comment" text NOT NULL,
        "student_id" uuid NOT NULL,
        "is_anonymous" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_teacher_reviews_student" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "chk_teacher_reviews_rating" CHECK ("rating" >= 1 AND "rating" <= 5)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_teacher_reviews_teacher_name" ON "teacher_reviews"("teacher_name")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_teacher_reviews_department" ON "teacher_reviews"("department")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_teacher_reviews_course_code" ON "teacher_reviews"("course_code")
    `);

    // campus_events
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "campus_events" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "title" varchar(200) NOT NULL,
        "description" text NOT NULL,
        "location" varchar(200) NOT NULL,
        "start_time" timestamp NOT NULL,
        "end_time" timestamp NOT NULL,
        "capacity" int DEFAULT 0 NOT NULL,
        "created_by_id" uuid NOT NULL,
        "status" event_status_enum DEFAULT 'UPCOMING' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_campus_events_created_by" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "chk_campus_events_time" CHECK ("end_time" > "start_time")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_campus_events_status" ON "campus_events"("status")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_campus_events_start_time" ON "campus_events"("start_time")
    `);

    // event_registrations
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "event_registrations" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "event_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "status" event_registration_status_enum DEFAULT 'REGISTERED' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_event_registrations_event" FOREIGN KEY ("event_id") REFERENCES "campus_events"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_event_registrations_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "uq_event_registrations_event_user" UNIQUE ("event_id", "user_id")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_event_registrations_user" ON "event_registrations"("user_id")
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_event_registrations_event_status" ON "event_registrations"("event_id", "status")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "event_registrations"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "campus_events"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "teacher_reviews"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "past_papers"`);

    await queryRunner.query(`DROP TYPE IF EXISTS "event_registration_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "event_status_enum"`);

    // Note: PostgreSQL cannot easily remove enum values; leave complaint_status_enum as-is
    await queryRunner.query(`
      ALTER TABLE "complaint_comments" DROP COLUMN IF EXISTS "is_internal"
    `);
  }
}
