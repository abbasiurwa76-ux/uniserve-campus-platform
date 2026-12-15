import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1702512000000 implements MigrationInterface {
  name = 'InitialSchema1702512000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create extensions
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create ENUM types
    await queryRunner.query(`
      CREATE TYPE "user_role_enum" AS ENUM ('STUDENT', 'FACULTY', 'DEPARTMENT_OFFICER', 'ADMIN')
    `);
    await queryRunner.query(`
      CREATE TYPE "complaint_status_enum" AS ENUM ('SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')
    `);
    await queryRunner.query(`
      CREATE TYPE "priority_enum" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT')
    `);
    await queryRunner.query(`
      CREATE TYPE "booking_status_enum" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED')
    `);
    await queryRunner.query(`
      CREATE TYPE "maintenance_status_enum" AS ENUM ('REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')
    `);

    // Create departments table
    await queryRunner.query(`
      CREATE TABLE "departments" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" varchar(100) UNIQUE NOT NULL,
        "description" text,
        "email" varchar(100),
        "phone" varchar(20),
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      )
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" varchar(100) NOT NULL,
        "email" varchar(100) UNIQUE NOT NULL,
        "registration_id" varchar(50) UNIQUE,
        "password" varchar(255) NOT NULL,
        "role" user_role_enum DEFAULT 'STUDENT' NOT NULL,
        "avatar_url" varchar(255),
        "is_active" boolean DEFAULT true NOT NULL,
        "department_id" uuid,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_users_department" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL
      )
    `);

    // Create facilities table
    await queryRunner.query(`
      CREATE TABLE "facilities" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" varchar(100) NOT NULL,
        "type" varchar(50) NOT NULL,
        "building" varchar(50),
        "room_number" varchar(20),
        "capacity" int DEFAULT 0 NOT NULL,
        "description" text,
        "amenities" text,
        "is_available" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      )
    `);

    // Create complaints table
    await queryRunner.query(`
      CREATE TABLE "complaints" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "title" varchar(200) NOT NULL,
        "description" text NOT NULL,
        "status" complaint_status_enum DEFAULT 'SUBMITTED' NOT NULL,
        "priority" priority_enum DEFAULT 'MEDIUM' NOT NULL,
        "submitted_by_id" uuid NOT NULL,
        "department_id" uuid,
        "predicted_department" varchar(100),
        "ai_confidence" float,
        "assigned_to_id" uuid,
        "resolved_at" timestamp,
        "due_date" timestamp,
        "is_overdue" boolean DEFAULT false NOT NULL,
        "student_feedback" text,
        "student_rating" int,
        "reopen_count" int DEFAULT 0 NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_complaints_submitted_by" FOREIGN KEY ("submitted_by_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_complaints_department" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL,
        CONSTRAINT "fk_complaints_assigned_to" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_complaints_status_priority" ON "complaints"("status", "priority")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_complaints_submitted_by" ON "complaints"("submitted_by_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_complaints_department" ON "complaints"("department_id")`,
    );

    // Create complaint_comments table
    await queryRunner.query(`
      CREATE TABLE "complaint_comments" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "complaint_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "content" text NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_complaint_comments_complaint" FOREIGN KEY ("complaint_id") REFERENCES "complaints"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_complaint_comments_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    // Create complaint_status_history table
    await queryRunner.query(`
      CREATE TABLE "complaint_status_history" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "complaint_id" uuid NOT NULL,
        "old_status" complaint_status_enum NOT NULL,
        "new_status" complaint_status_enum NOT NULL,
        "changed_by_id" uuid,
        "notes" text,
        "changed_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_complaint_history_complaint" FOREIGN KEY ("complaint_id") REFERENCES "complaints"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_complaint_history_user" FOREIGN KEY ("changed_by_id") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);

    // Create bookings table
    await queryRunner.query(`
      CREATE TABLE "bookings" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "facility_id" uuid NOT NULL,
        "start_time" timestamp NOT NULL,
        "end_time" timestamp NOT NULL,
        "purpose" text,
        "status" booking_status_enum DEFAULT 'PENDING' NOT NULL,
        "approved_by_id" uuid,
        "rejection_reason" text,
        "is_recurring" boolean DEFAULT false NOT NULL,
        "parent_booking_id" uuid,
        "recurrence_pattern" varchar(50),
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_bookings_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_bookings_facility" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE CASCADE,
        CONSTRAINT "chk_booking_time" CHECK ("end_time" > "start_time")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_bookings_facility_time" ON "bookings"("facility_id", "start_time", "end_time")`,
    );
    await queryRunner.query(`CREATE INDEX "idx_bookings_user" ON "bookings"("user_id")`);

    // Create maintenance_requests table
    await queryRunner.query(`
      CREATE TABLE "maintenance_requests" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "title" varchar(200) NOT NULL,
        "description" text NOT NULL,
        "status" maintenance_status_enum DEFAULT 'REPORTED' NOT NULL,
        "priority" priority_enum DEFAULT 'MEDIUM' NOT NULL,
        "facility_id" uuid NOT NULL,
        "requester_id" uuid NOT NULL,
        "assigned_to_id" uuid,
        "completed_at" timestamp,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_maintenance_facility" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_maintenance_requester" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_maintenance_assigned_to" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_maintenance_status" ON "maintenance_requests"("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_maintenance_facility" ON "maintenance_requests"("facility_id")`,
    );

    // Create announcements table
    await queryRunner.query(`
      CREATE TABLE "announcements" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "title" varchar(200) NOT NULL,
        "content" text NOT NULL,
        "created_by_id" uuid NOT NULL,
        "target_role" user_role_enum,
        "target_department_id" uuid,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_announcements_created_by" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);

    // Create notifications table
    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "title" varchar(200) NOT NULL,
        "message" text NOT NULL,
        "type" varchar(50),
        "related_entity_type" varchar(50),
        "related_entity_id" uuid,
        "is_read" boolean DEFAULT false NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_notifications_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_notifications_user_read" ON "notifications"("user_id", "is_read")`,
    );

    // Create attachments table
    await queryRunner.query(`
      CREATE TABLE "attachments" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "file_name" varchar(255) NOT NULL,
        "file_path" varchar(500) NOT NULL,
        "file_type" varchar(100) NOT NULL,
        "file_size" int NOT NULL,
        "complaint_id" uuid,
        "maintenance_request_id" uuid,
        "uploaded_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_attachments_complaint" FOREIGN KEY ("complaint_id") REFERENCES "complaints"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_attachments_maintenance" FOREIGN KEY ("maintenance_request_id") REFERENCES "maintenance_requests"("id") ON DELETE CASCADE
      )
    `);

    // Create audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "user_id" uuid,
        "user_email" varchar(100),
        "action" varchar(50) NOT NULL,
        "entity" varchar(50),
        "entity_id" uuid,
        "metadata" jsonb,
        "ip_address" varchar(45),
        "user_agent" text,
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    await queryRunner.query(`CREATE INDEX "idx_audit_user" ON "audit_logs"("user_id")`);
    await queryRunner.query(`CREATE INDEX "idx_audit_action" ON "audit_logs"("action")`);
    await queryRunner.query(`CREATE INDEX "idx_audit_created" ON "audit_logs"("created_at")`);

    // Create refresh_tokens table
    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "token" text NOT NULL,
        "user_id" uuid NOT NULL,
        "expires_at" timestamp NOT NULL,
        "is_revoked" boolean DEFAULT false NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "fk_refresh_tokens_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "idx_refresh_token" ON "refresh_tokens"("token")`);
    await queryRunner.query(`CREATE INDEX "idx_refresh_user" ON "refresh_tokens"("user_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse order
    await queryRunner.query(`DROP TABLE IF EXISTS "refresh_tokens" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "attachments" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "notifications" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "announcements" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "maintenance_requests" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "bookings" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "complaint_status_history" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "complaint_comments" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "complaints" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "facilities" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "departments" CASCADE`);

    // Drop ENUM types
    await queryRunner.query(`DROP TYPE IF EXISTS "maintenance_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "booking_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "priority_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "complaint_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "user_role_enum"`);
  }
}
