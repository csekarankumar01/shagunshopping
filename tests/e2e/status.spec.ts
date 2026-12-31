import { expect, test } from '@playwright/test';

test('the website reports that the system is online', async ({ page }) => {
  // The API can start after the website, and the page is rendered once per visit, so visit again.
  await expect(async () => {
    await page.goto('/');
    await expect(page.getByRole('status')).toHaveText('System online', { timeout: 1000 });
  }).toPass({ timeout: 45_000 });
});
