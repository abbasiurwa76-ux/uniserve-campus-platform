import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USERNAME || 'uniserve',
  password: process.env.DATABASE_PASSWORD || 'uniserve_dev_2026',
  database: process.env.DATABASE_NAME || 'uniserve_db',
}));
