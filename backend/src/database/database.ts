import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema/index.js';

export type Database = {
  db: NodePgDatabase<typeof schema>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
};

export function createDatabase(url: string): Database {
  const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: 2000 });
  // Without a listener, a dropped idle connection (database restart) would crash the process.
  pool.on('error', (error) => console.error(`Database connection lost: ${error.message}`));

  return {
    db: drizzle(pool, { schema }),
    async ping() {
      try {
        await pool.query({ text: 'select 1', query_timeout: 2000 } as pg.QueryConfig);
        return true;
      } catch {
        return false;
      }
    },
    close: () => pool.end(),
  };
}
