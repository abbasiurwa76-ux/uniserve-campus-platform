import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from 'dotenv';
import { join } from 'path';

// Load environment variables
config();

if (!process.env.DATABASE_PASSWORD) {
  throw new Error('DATABASE_PASSWORD is not set. Copy .env.example to .env and fill it in.');
}

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USERNAME || 'uniserve',
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME || 'uniserve_db',
  entities: [join(__dirname, 'entities', '*.entity{.ts,.js}')],
  migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
  migrationsTransactionMode: 'each',
  synchronize: false, // Always use migrations in production
  logging: process.env.NODE_ENV === 'development',
};

const dataSource = new DataSource(dataSourceOptions);

export default dataSource;
