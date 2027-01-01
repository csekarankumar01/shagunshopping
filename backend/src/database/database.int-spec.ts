import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { testDatabaseUrl } from '../../test/test-database.js';
import { createDatabase, type Database } from './database.js';
import { runMigrations } from './migrate.js';

describe('database', () => {
  let database: Database;

  beforeAll(async () => {
    database = createDatabase(testDatabaseUrl());
    await runMigrations(testDatabaseUrl());
  });

  afterAll(() => database.close());

  it('reaches Postgres', async () => expect(await database.ping()).toBe(true));

  it('reports false when unreachable', async () => {
    const unreachable = createDatabase('postgres://u:p@127.0.0.1:1/x_test');
    expect(await unreachable.ping()).toBe(false);
    await unreachable.close();
  });

  it('can migrate twice', async () => {
    await expect(runMigrations(testDatabaseUrl())).resolves.toBeUndefined();
  });

  it('has trigram search enabled', async () => {
    const { rows } = await database.db.execute(sql`select 1 from pg_extension where extname = 'pg_trgm'`);
    expect(rows).toHaveLength(1);
  });
});
