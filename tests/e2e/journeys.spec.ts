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
  await expect(page.getByRole('heading', { name: 'Trending now' })).toBeVisible();
  await page.goto('/shop?q=sunscren');
  await page.getByRole('link', { name: 'Cover Up Dewy Sunscreen SPF 70' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cover Up Dewy Sunscreen SPF 70' })).toBeVisible();
  await page.getByRole('button', { name: 'Add to bag' }).click();
  // Adding opens the bag, which says how far away free delivery is.
  const bag = page.getByRole('dialog', { name: 'Your bag' });
  await expect(bag.getByRole('link', { name: 'Cover Up Dewy Sunscreen SPF 70' })).toBeVisible();
  await expect(bag.getByText(/^Add ₹[\d,]+ more for free delivery/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bag).toBeHidden();

  await page.getByRole('button', { name: 'Cart, 1 item' }).click();
  await bag.getByRole('link', { name: 'View full bag' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your bag' })).toBeVisible();
  await expect(bag).toBeHidden();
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
  await shop.getByRole('button', { name: 'Log in', exact: true }).click();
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
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Brand', { exact: true }).fill('Test');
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
  await page.getByRole('link', { name: 'Products', exact: true }).click();
  await page.getByRole('link', { name }).click();
  await page.getByLabel('Show in the shop').uncheck();
  await page.getByRole('button', { name: 'Save product' }).click();
});

test('a visitor finds a product as they type, and free delivery unlocks in the bag', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByLabel('Search products or brands').fill('vitamin c brightning');
  await search.getByRole('link', { name: /Vitamin C Brightening Serum/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Vitamin C Brightening Serum' })).toBeVisible();
  await expect(search).toBeHidden();

  await page.getByRole('button', { name: 'Add to bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Your bag' });
  const more = bag.getByRole('button', { name: 'One more Vitamin C Brightening Serum' });
  await more.click();
  await expect(bag.getByText('Your bag (2)')).toBeVisible();
  await more.click();
  await expect(bag.getByText('Free delivery unlocked', { exact: true })).toBeVisible();
  await expect(bag.getByText('Free delivery when paid online')).toBeVisible();
});

test('the shop is filtered and sorted from its drawer', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Filter and sort' }).click();
  const drawer = page.getByRole('dialog', { name: 'Filter and sort' });
  await drawer.getByRole('button', { name: 'Haircare' }).click();
  await drawer.getByRole('button', { name: 'Price: low to high' }).click();
  await drawer.getByRole('button', { name: /^Show \d+ products$/ }).click();
  await expect(drawer).toBeHidden();
  await expect(page).toHaveURL(/category=Haircare.*sort=price_asc/);
  await expect(page.getByRole('heading', { level: 1, name: 'Haircare' })).toBeVisible();
});

test('the pages fit a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ['/', '/shop', '/cart', '/signin', '/about', '/policies']) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
  await page.goto('/shop');
  await page.getByRole('button', { name: /^Quick add/ }).first().click();
  await expect(page.getByRole('dialog', { name: 'Your bag' })).toBeVisible();
  await page.getByRole('dialog', { name: 'Your bag' }).getByRole('link', { name: 'View full bag' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your bag' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'full bag').toBeLessThanOrEqual(0);
});

test('a session that ends mid-visit asks for sign-in instead of loading for ever', async ({ page, context }) => {
  await page.goto('/signin?next=/cart');
  await page.getByLabel('Email').fill('owner@shagun.local');
  await page.getByLabel('Password').fill('owner-demo-123');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page).toHaveURL(/:\d+\/cart$/);
  await context.clearCookies();
  await page.getByRole('link', { name: 'Profile' }).or(page.getByRole('link', { name: 'My account' })).first().click();
  await expect(page.getByRole('heading', { name: 'Please sign in' })).toBeVisible();
});

test('someone signing up can have the code sent again', async ({ page, request }) => {
  const email = `again${Date.now()}@example.com`;
  await page.goto('/signin');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill('Asha Verma');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('a-long-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  const first = await codeFor(request, email);
  await page.getByRole('button', { name: 'Resend code' }).click();
  await expect(page.getByText('We sent a new code')).toBeVisible();
  let second = first;
  await expect(async () => {
    second = await codeFor(request, email);
    expect(second).not.toBe(first);
  }).toPass({ timeout: 20_000 });
  await page.getByLabel('6-digit code').fill(second);
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page).not.toHaveURL(/signin/);
});
