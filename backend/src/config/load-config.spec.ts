import { describe, expect, it } from 'vitest';
import { loadConfig } from './load-config.js';

const valid = { DATABASE_URL: 'postgres://u:p@127.0.0.1:5433/shagun', FRONTEND_ORIGIN: 'http://localhost:3000' };

describe('loadConfig', () => {
  it('applies defaults', () => expect(loadConfig(valid)).toMatchObject({ port: 4000, nodeEnv: 'development' }));

  it('names a missing variable', () =>
    expect(() => loadConfig({ ...valid, DATABASE_URL: undefined })).toThrow('DATABASE_URL'));

  it('rejects a bad port', () => expect(() => loadConfig({ ...valid, PORT: 'abc' })).toThrow('PORT'));
});
