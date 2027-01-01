import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';
import { testDatabaseUrl } from '../../backend/test/test-database.js';
import { loadEnvFile } from '../../backend/src/config/load-env-file.js';

loadEnvFile();

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  workers: 1,
  use: { baseURL: 'http://localhost:3000' },
  // Starts the API and the website against the test database, never the development one.
  // Postgres must already be running.
  webServer: {
    command: 'npm run db:migrate && npm run db:seed && npm run dev',
    // Empty keys win over .env: browser tests use the test payment page and the local inbox, never real accounts.
    env: {
      ...(process.env as Record<string, string>), DATABASE_URL: testDatabaseUrl(),
      RAZORPAY_KEY_ID: '', RAZORPAY_KEY_SECRET: '', RAZORPAY_WEBHOOK_SECRET: '', RESEND_API_KEY: '',
    },
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    // Through the website to the API, so both are ready.
    url: 'http://localhost:3000/api/v1/health',
    // A server already running would be using the development database.
    reuseExistingServer: false,
    timeout: 90_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
});
