import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * "Continue with Google": remember which Google account (the token's `sub`)
 * belongs to which user, so a later sign-in finds the same account even if
 * the Google e-mail address changes.
 */
export class GoogleSignIn1703300000000 implements MigrationInterface {
  name = 'GoogleSignIn1703300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "google_id" varchar(64)`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_users_google_id" ON "users" ("google_id") WHERE "google_id" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_users_google_id"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "google_id"`);
  }
}
