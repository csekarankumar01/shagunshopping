import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';
import { testDatabaseUrl } from '../../backend/test/test-database.js';
import { loadEnvFile } from '../../backend/src/config/load-env-file.js';

loadEnvFile();

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  use: { baseURL: 'http://localhost:3000' },
  // Starts the API and the website against the test database, never the development one.
  // Postgres must already be running.
  webServer: {
    command: 'npm run db:migrate && npm run dev',
    env: { ...(process.env as Record<string, string>), DATABASE_URL: testDatabaseUrl() },
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    url: 'http://localhost:3000',
    // A server already running would be using the development database.
    reuseExistingServer: false,
    timeout: 90_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
});
