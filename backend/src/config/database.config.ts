import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USERNAME || 'uniserve',
  // No fallback: validation.schema.ts refuses to boot without DATABASE_PASSWORD.
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME || 'uniserve_db',
}));
