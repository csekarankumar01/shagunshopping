import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadEnvFile } from './load-env-file.js';

const folder = mkdtempSync(join(tmpdir(), 'shagun-env-'));

describe('loadEnvFile', () => {
  afterEach(() => {
    delete process.env.SHAGUN_PROBE;
  });

  it('carries on when there is no file', () => expect(() => loadEnvFile(join(folder, 'missing'))).not.toThrow());

  it('loads the file, without replacing a variable that is already set', () => {
    const file = join(folder, '.env');
    writeFileSync(file, 'SHAGUN_PROBE=from-file\n');
    loadEnvFile(file);
    expect(process.env.SHAGUN_PROBE).toBe('from-file');
    process.env.SHAGUN_PROBE = 'from-environment';
    loadEnvFile(file);
    expect(process.env.SHAGUN_PROBE).toBe('from-environment');
  });
});
