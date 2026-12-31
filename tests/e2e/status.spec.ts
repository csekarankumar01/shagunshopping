import { expect, test } from '@playwright/test';
import pg from 'pg';

test('the website reports that the system is online, using the test database', async ({ page }) => {
  // The API can start after the website, and the page is rendered once per visit, so visit again.
  await expect(async () => {
    await page.goto('/status');
    await expect(page.getByRole('status')).toHaveText('System online', { timeout: 1000 });
  }).toPass({ timeout: 45_000 });

  const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await client.connect();
  const { rows } = await client.query(
    'select count(*)::int as others from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()',
  );
  await client.end();
  expect(rows[0].others).toBeGreaterThan(0);
});
