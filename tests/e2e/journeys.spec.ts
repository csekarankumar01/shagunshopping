import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

/** Reads the latest sign-in code from the local test inbox. */
async function codeFor(request: APIRequestContext, email: string) {
  let code = '';
  await expect(async () => {
    const reply = await request.get(`http://127.0.0.1:8025/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    code = /\b\d{6}\b/.exec((await reply.json()).messages?.[0]?.Subject ?? '')?.[0] ?? '';
    expect(code).not.toBe('');
  }).toPass({ timeout: 20_000 });
  return code;
}

async function fillAddress(page: Page) {
  await page.getByLabel('Full name').fill('Asha Verma');
  await page.getByLabel('Mobile number').fill('9876543210');
  await page.getByLabel('Address', { exact: true }).fill('12 Abu Lane');
  await page.getByLabel('PIN code').fill('250001');
}

test('a visitor fills a cart, signs up, pays, and the owner ships the order', async ({ page, browser, request }) => {
  const email = `asha${Date.now()}@example.com`;
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'New on the shelf' })).toBeVisible();
  await page.goto('/shop?q=sunscren');
  await page.getByRole('link', { name: 'Matte Sunscreen SPF 50' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Matte Sunscreen SPF 50' })).toBeVisible();
  // The related products below have their own buttons; the first belongs to this page.
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await expect(page.getByText('Added to your cart')).toBeVisible();

  await page.getByRole('link', { name: /^Cart/ }).click();
  await page.getByRole('link', { name: 'Sign in to order' }).click();
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill('Asha Verma');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('a-long-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('6-digit code').fill(await codeFor(request, email));
  await page.getByRole('button', { name: 'Confirm' }).click();

  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
  await fillAddress(page);
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await page.getByRole('button', { name: 'Pay successfully' }).click();
  await expect(page.getByText('Placed').first()).toBeVisible();
  const number = (await page.getByRole('heading', { level: 1 }).innerText()).replace('Order ', '');

  const shop = await (await browser.newContext()).newPage();
  await shop.goto('/signin?next=/owner/orders');
  await shop.getByLabel('Email').fill('owner@shagun.local');
  await shop.getByLabel('Password').fill('owner-demo-123');
  await shop.getByRole('button', { name: 'Sign in', exact: true }).click();
  const row = shop.getByRole('listitem').filter({ has: shop.getByText(number, { exact: true }) });
  await row.getByRole('button', { name: 'Mark packed' }).click();
  await expect(row.getByText('Packed')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Packed').first()).toBeVisible();
});

test('the owner adds a product, sells it at the counter and sees stock fall', async ({ page }) => {
  const name = `Test Soap ${Date.now()}`;
  await page.goto('/signin?next=/owner/products/new');
  await page.getByLabel('Email').fill('owner@shagun.local');
  await page.getByLabel('Password').fill('owner-demo-123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Brand').fill('Test');
  await page.getByLabel('MRP (₹)').fill('100');
  await page.getByLabel('Our price (₹)').fill('90');
  await page.getByLabel('Stock now').fill('3');
  await page.getByRole('button', { name: 'Save product' }).click();
  await expect(page.getByRole('link', { name })).toBeVisible();

  await page.getByRole('link', { name: 'Counter bill' }).click();
  await page.getByLabel('Scan a barcode or type a name').fill(name);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'Complete sale' }).click();
  await expect(page.getByText(/Bill #\d+ saved/)).toBeVisible();

  await page.getByRole('link', { name: 'Stock', exact: true }).click();
  await page.getByLabel('Find by name or barcode').fill(name);
  await expect(page.getByRole('listitem').filter({ hasText: name })).toContainText('2 on the shelf');

  // Remove the test product from the shop window.
  await page.getByRole('link', { name: 'Products' }).click();
  await page.getByRole('link', { name }).click();
  await page.getByLabel('Show in the shop').uncheck();
  await page.getByRole('button', { name: 'Save product' }).click();
});

test('the pages fit a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ['/', '/shop', '/cart', '/signin']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
});
