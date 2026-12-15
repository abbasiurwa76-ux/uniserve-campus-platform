import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds the remaining campus-service modules required by the project brief:
 *  - department workflow codes (routing of transport / maintenance / lost & found)
 *  - complaint location
 *  - lost & found items
 *  - transportation requests
 *  - indexes for notification polling and integrity constraints
 */
export class CampusServicesExpansion1703000000000 implements MigrationInterface {
  name = 'CampusServicesExpansion1703000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ---- Departments: stable workflow code ----
    await queryRunner.query(
      `ALTER TABLE "departments" ADD COLUMN IF NOT EXISTS "code" varchar(30)`,
    );
    await queryRunner.query(`
      UPDATE "departments" SET "code" = CASE "name"
        WHEN 'IT Department' THEN 'IT'
        WHEN 'Maintenance' THEN 'MAINTENANCE'
        WHEN 'Administration' THEN 'ADMINISTRATION'
        WHEN 'Transport' THEN 'TRANSPORT'
        WHEN 'Security' THEN 'SECURITY'
        ELSE "code" END
      WHERE "code" IS NULL
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "uq_departments_code" ON "departments" ("code")`,
    );

    // ---- Complaints: location + rating integrity ----
    await queryRunner.query(
      `ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "location" varchar(200)`,
    );
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "complaints" ADD CONSTRAINT "chk_complaints_rating"
          CHECK ("student_rating" IS NULL OR ("student_rating" >= 1 AND "student_rating" <= 5));
      EXCEPTION WHEN duplicate_object THEN null;
      END $$;
    `);

    // ---- Enums ----
    const enums: Array<[string, string[]]> = [
      ['lost_found_type_enum', ['LOST', 'FOUND']],
      [
        'lost_found_category_enum',
        [
          'ELECTRONICS',
          'DOCUMENTS',
          'ID_CARD',
          'KEYS',
          'BAGS',
          'CLOTHING',
          'BOOKS',
          'ACCESSORIES',
          'OTHER',
        ],
      ],
      ['lost_found_status_enum', ['OPEN', 'CLAIMED', 'RETURNED', 'CLOSED']],
      ['transport_status_enum', ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED']],
      ['vehicle_type_enum', ['CAR', 'VAN', 'COASTER', 'BUS']],
    ];
    for (const [name, values] of enums) {
      await queryRunner.query(`
        DO $$ BEGIN
          CREATE TYPE "${name}" AS ENUM (${values.map((v) => `'${v}'`).join(', ')});
        EXCEPTION WHEN duplicate_object THEN null;
        END $$;
      `);
    }

    // ---- Lost & Found ----
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "lost_found_items" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "type" lost_found_type_enum NOT NULL,
        "title" varchar(150) NOT NULL,
        "description" text NOT NULL,
        "category" lost_found_category_enum NOT NULL DEFAULT 'OTHER',
        "location" varchar(200) NOT NULL,
        "occurred_on" date NOT NULL,
        "image_url" text,
        "status" lost_found_status_enum NOT NULL DEFAULT 'OPEN',
        "reported_by_id" uuid NOT NULL,
        "claimed_by_id" uuid,
        "claim_message" text,
        "claimed_at" timestamp,
        "resolved_by_id" uuid,
        "resolved_at" timestamp,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "fk_lost_found_reporter" FOREIGN KEY ("reported_by_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_lost_found_claimer" FOREIGN KEY ("claimed_by_id") REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_lost_found_resolver" FOREIGN KEY ("resolved_by_id") REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "chk_lost_found_claimer_not_reporter" CHECK ("claimed_by_id" IS NULL OR "claimed_by_id" <> "reported_by_id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_lost_found_status_type" ON "lost_found_items" ("status", "type")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_lost_found_reporter" ON "lost_found_items" ("reported_by_id")`,
    );

    // ---- Transport ----
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "transport_requests" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "requester_id" uuid NOT NULL,
        "vehicle_type" vehicle_type_enum NOT NULL,
        "pickup_location" varchar(200) NOT NULL,
        "destination" varchar(200) NOT NULL,
        "departure_time" timestamp NOT NULL,
        "return_time" timestamp,
        "passengers" int NOT NULL,
        "purpose" text NOT NULL,
        "status" transport_status_enum NOT NULL DEFAULT 'PENDING',
        "vehicle_number" varchar(30),
        "driver_name" varchar(100),
        "driver_phone" varchar(20),
        "officer_notes" text,
        "handled_by_id" uuid,
        "created_at" timestamp NOT NULL DEFAULT now(),
        "updated_at" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "fk_transport_requester" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_transport_handler" FOREIGN KEY ("handled_by_id") REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "chk_transport_passengers" CHECK ("passengers" BETWEEN 1 AND 60),
        CONSTRAINT "chk_transport_return" CHECK ("return_time" IS NULL OR "return_time" > "departure_time")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_transport_status_departure" ON "transport_requests" ("status", "departure_time")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_transport_requester" ON "transport_requests" ("requester_id")`,
    );

    // ---- Notifications: fast unread lookups ----
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_notifications_user_read" ON "notifications" ("user_id", "is_read")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_notifications_user_read"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "transport_requests"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "lost_found_items"`);
    for (const t of [
      'vehicle_type_enum',
      'transport_status_enum',
      'lost_found_status_enum',
      'lost_found_category_enum',
      'lost_found_type_enum',
    ]) {
      await queryRunner.query(`DROP TYPE IF EXISTS "${t}"`);
    }
    await queryRunner.query(
      `ALTER TABLE "complaints" DROP CONSTRAINT IF EXISTS "chk_complaints_rating"`,
    );
    await queryRunner.query(`ALTER TABLE "complaints" DROP COLUMN IF EXISTS "location"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "uq_departments_code"`);
    await queryRunner.query(`ALTER TABLE "departments" DROP COLUMN IF EXISTS "code"`);
  }
}
