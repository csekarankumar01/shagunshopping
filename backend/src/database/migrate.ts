import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { loadEnvFile } from '../config/load-env-file.js';

const migrationsFolder = join(dirname(fileURLToPath(import.meta.url)), 'migrations');

export async function runMigrations(url: string): Promise<void> {
  const pool = new pg.Pool({ connectionString: url });
  try {
    await migrate(drizzle(pool), { migrationsFolder });
  } finally {
    await pool.end();
  }
}

// `npm run db:migrate` runs this file directly.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  loadEnvFile();
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  await runMigrations(process.env.DATABASE_URL);
  console.log('Migrations applied');
}
