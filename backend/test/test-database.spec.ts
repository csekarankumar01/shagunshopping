import { describe, expect, it } from 'vitest';
import { testDatabaseUrl } from './test-database.js';

describe('testDatabaseUrl', () => {
  it('refuses a database not ending in _test', () =>
    expect(() => testDatabaseUrl({ TEST_DATABASE_URL: 'postgres://u:p@127.0.0.1:5433/shagun' })).toThrow('_test'));

  it('returns a test database address', () => {
    const url = 'postgres://u:p@127.0.0.1:5433/shagun_test';
    expect(testDatabaseUrl({ TEST_DATABASE_URL: url })).toBe(url);
  });

  it('refuses when nothing is set', () => expect(() => testDatabaseUrl({})).toThrow('TEST_DATABASE_URL'));
});
