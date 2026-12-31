import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema/index.js';

export type Database = {
  db: NodePgDatabase<typeof schema>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
};

export function createDatabase(url: string): Database {
  const pool = new pg.Pool({ connectionString: url, max: 20, connectionTimeoutMillis: 10_000 });
  // Without a listener, a dropped idle connection (database restart) would crash the process.
  pool.on('error', (error) => console.error(`Database connection lost: ${error.message}`));

  return {
    db: drizzle(pool, { schema }),
    async ping() {
      const query = pool.query('select 1').then(() => true, () => false);
      const slow = new Promise<boolean>((resolve) => setTimeout(resolve, 2000, false).unref());
      return Promise.race([query, slow]);
    },
    close: () => pool.end(),
  };
}

export type Db = Database['db'];
/** A query runner: the pool, or the transaction the caller is inside. */
export type Tx = Db | Parameters<Parameters<Db['transaction']>[0]>[0];
