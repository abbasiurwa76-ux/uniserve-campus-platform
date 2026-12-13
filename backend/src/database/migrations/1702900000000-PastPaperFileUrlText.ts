import { MigrationInterface, QueryRunner } from 'typeorm';

export class PastPaperFileUrlText1702900000000 implements MigrationInterface {
  name = 'PastPaperFileUrlText1702900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "past_papers"
        ALTER COLUMN "file_url" TYPE text
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "past_papers"
        ALTER COLUMN "file_url" TYPE varchar(500)
    `);
  }
}
