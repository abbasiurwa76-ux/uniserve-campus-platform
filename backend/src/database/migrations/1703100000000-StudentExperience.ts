import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Student-facing improvements:
 *  - richer profile (phone, programme, semester, bio, photo)
 *  - comments / questions on past papers
 *  - event poster, external link, and ticket details on registrations
 *  - university bus routes (timetable) and student ride sharing posts
 */
export class StudentExperience1703100000000 implements MigrationInterface {
  name = 'StudentExperience1703100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ---- Profile ----
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "avatar_url" TYPE text`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone" varchar(20)`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "program" varchar(100)`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "semester" smallint`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "bio" varchar(500)`);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "users" ADD CONSTRAINT "chk_users_semester"
          CHECK ("semester" IS NULL OR ("semester" >= 1 AND "semester" <= 12));
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    // ---- Past paper comments ----
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "past_paper_comments" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "paper_id" uuid NOT NULL REFERENCES "past_papers"("id") ON DELETE CASCADE,
        "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "question_ref" varchar(20),
        "content" text NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_paper_comments_paper" ON "past_paper_comments" ("paper_id", "created_at")`,
    );

    // ---- Events: poster + link, ticket details ----
    await queryRunner.query(
      `ALTER TABLE "campus_events" ADD COLUMN IF NOT EXISTS "poster_url" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "campus_events" ADD COLUMN IF NOT EXISTS "external_link" varchar(500)`,
    );
    await queryRunner.query(
      `ALTER TABLE "event_registrations" ADD COLUMN IF NOT EXISTS "attendee_name" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "event_registrations" ADD COLUMN IF NOT EXISTS "attendee_phone" varchar(20)`,
    );
    await queryRunner.query(
      `ALTER TABLE "event_registrations" ADD COLUMN IF NOT EXISTS "ticket_quantity" int NOT NULL DEFAULT 1`,
    );
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "event_registrations" ADD CONSTRAINT "chk_event_reg_tickets"
          CHECK ("ticket_quantity" >= 1 AND "ticket_quantity" <= 10);
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    // ---- University bus routes ----
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "bus_routes" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "route_number" varchar(10) NOT NULL UNIQUE,
        "name" varchar(120) NOT NULL,
        "stops" jsonb NOT NULL DEFAULT '[]',
        "return_departure" varchar(5) NOT NULL,
        "operating_days" varchar(40) NOT NULL DEFAULT 'Mon-Fri',
        "vehicle_number" varchar(20),
        "seats" int NOT NULL DEFAULT 40,
        "fare_per_month" int NOT NULL DEFAULT 0,
        "contact_phone" varchar(20),
        "notes" varchar(300),
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);
    const routes: Array<[string, string, Array<[string, string]>, string, string]> = [
      [
        '1',
        'Rawalpindi Saddar',
        [
          ['Saddar (Bank Road)', '06:50'],
          ['Committee Chowk', '07:05'],
          ['6th Road', '07:15'],
          ['Faizabad', '07:25'],
          ['Air University (E-9)', '07:55'],
        ],
        '16:15',
        'RIM-1101',
      ],
      [
        '2',
        'Bahria Town / DHA',
        [
          ['Bahria Town Phase 7', '06:45'],
          ['Bahria Town Phase 4', '06:55'],
          ['DHA Phase 2 Gate', '07:10'],
          ['Gulberg Greens', '07:25'],
          ['Air University (E-9)', '07:55'],
        ],
        '16:15',
        'RIM-1102',
      ],
      [
        '3',
        'G-11 / I-8',
        [
          ['Golra Mor', '07:00'],
          ['G-11 Markaz', '07:10'],
          ['G-9 Karachi Company', '07:20'],
          ['I-8 Markaz', '07:35'],
          ['Air University (E-9)', '07:55'],
        ],
        '16:20',
        'RIM-1103',
      ],
      [
        '4',
        'Faisal Town / Chaklala',
        [
          ['Faisal Town', '06:55'],
          ['Chaklala Scheme 3', '07:10'],
          ['Koral Chowk', '07:25'],
          ['Air University (E-9)', '07:55'],
        ],
        '16:15',
        'RIM-1104',
      ],
    ];
    for (const [num, name, stops, ret, vehicle] of routes) {
      await queryRunner.query(
        `INSERT INTO "bus_routes" ("route_number", "name", "stops", "return_departure", "vehicle_number", "seats", "fare_per_month", "contact_phone")
         VALUES ($1, $2, $3::jsonb, $4, $5, 45, 6500, '051-1234570')
         ON CONFLICT ("route_number") DO NOTHING`,
        [num, name, JSON.stringify(stops.map(([stop, time]) => ({ stop, time }))), ret, vehicle],
      );
    }

    // ---- Student ride sharing ----
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "ride_posts" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "type" varchar(10) NOT NULL CHECK ("type" IN ('OFFER', 'REQUEST')),
        "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "from_area" varchar(120) NOT NULL,
        "to_area" varchar(120) NOT NULL,
        "departure_time" varchar(5) NOT NULL,
        "return_time" varchar(5),
        "days" varchar(40) NOT NULL DEFAULT 'Mon-Fri',
        "seats" int NOT NULL CHECK ("seats" >= 1 AND "seats" <= 8),
        "contact_phone" varchar(20) NOT NULL,
        "vehicle" varchar(80),
        "cost_per_month" int,
        "notes" varchar(500),
        "moderation_status" "moderation_status_enum" NOT NULL DEFAULT 'PENDING',
        "ai_review_note" text,
        "reviewed_by_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
        "reviewed_at" TIMESTAMP,
        "rejection_reason" text,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_ride_posts_board" ON "ride_posts" ("moderation_status", "is_active", "type")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "ride_posts"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "bus_routes"`);
    await queryRunner.query(
      `ALTER TABLE "event_registrations" DROP CONSTRAINT IF EXISTS "chk_event_reg_tickets"`,
    );
    await queryRunner.query(
      `ALTER TABLE "event_registrations" DROP COLUMN IF EXISTS "ticket_quantity", DROP COLUMN IF EXISTS "attendee_phone", DROP COLUMN IF EXISTS "attendee_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "campus_events" DROP COLUMN IF EXISTS "external_link", DROP COLUMN IF EXISTS "poster_url"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "past_paper_comments"`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "chk_users_semester"`);
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN IF EXISTS "bio", DROP COLUMN IF EXISTS "semester", DROP COLUMN IF EXISTS "program", DROP COLUMN IF EXISTS "phone"`,
    );
  }
}
