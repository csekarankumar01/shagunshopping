// 500 buyers order the last 10 units at the same moment. Exactly 10 must succeed.
// Runs its own API against the test database. Needs: npm run services:up && npm run build
import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import pg from 'pg';

const BUYERS = 500;
const UNITS = 10;
const PORT = 4100;
if (existsSync('.env')) process.loadEnvFile('.env');
const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith('_test')) throw new Error('TEST_DATABASE_URL must name a *_test database');

const api = spawn('node', ['backend/dist/main.js'], {
  env: { ...process.env, NODE_ENV: 'test', PORT: String(PORT), DATABASE_URL: url, RAZORPAY_KEY_ID: '', RESEND_API_KEY: '' },
  stdio: ['ignore', 'ignore', 'inherit'],
});
const client = new pg.Client({ connectionString: url });
const run = randomUUID().slice(0, 8);

try {
  await client.connect();
  for (let i = 0; ; i++) {
    if (await fetch(`http://127.0.0.1:${PORT}/api/v1/health`).then((r) => r.ok, () => false)) break;
    if (i > 50) throw new Error('The API did not start');
    await new Promise((r) => setTimeout(r, 200));
  }

  const { rows: [product] } = await client.query(
    `insert into products (slug, name, brand, category, active) values ($1, $1, 'Load', 'Face', true) returning id`, [`load-${run}`]);
  const { rows: [variant] } = await client.query(
    `insert into variants (product_id, label, mrp, price) values ($1, 'One', 10000, 10000) returning id`, [product.id]);
  await client.query('insert into stock_levels (variant_id, on_hand) values ($1, $2)', [variant.id, UNITS]);

  // Accounts and carts are written directly: sign-up is not what is being measured.
  const tokens = Array.from({ length: BUYERS }, () => randomUUID());
  for (const [i, token] of tokens.entries()) {
    const { rows: [user] } = await client.query(
      `insert into users (email, name, password_hash, verified_at) values ($1, 'Buyer', 'x', now()) returning id`,
      [`load-${run}-${i}@example.com`]);
    await client.query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '1 hour')`,
      [createHash('sha256').update(token).digest('hex'), user.id]);
    await client.query('insert into cart_items (user_id, variant_id, qty) values ($1, $2, 1)', [user.id, variant.id]);
  }

  const address = { fullName: 'Buyer', phone: '9876543210', line1: '1 Road', city: 'Meerut', state: 'UP', pincode: '250001' };
  const started = performance.now();
  const results = await Promise.all(tokens.map(async (token) => {
    const from = performance.now();
    const reply = await fetch(`http://127.0.0.1:${PORT}/api/v1/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: `sid=${token}` },
      body: JSON.stringify({ address, paymentMethod: 'cod', idempotencyKey: randomUUID() }),
    });
    await reply.arrayBuffer();
    return { status: reply.status, ms: performance.now() - from };
  }));
  const seconds = ((performance.now() - started) / 1000).toFixed(1);

  const count = (status) => results.filter((r) => r.status === status).length;
  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  const { rows: [stock] } = await client.query('select on_hand, held from stock_levels where variant_id = $1', [variant.id]);
  console.log(`${BUYERS} buyers, ${UNITS} units, ${seconds}s. Bought: ${count(201)}. Told it ran out: ${count(409)}. ` +
    `Other replies: ${BUYERS - count(201) - count(409)}. Left on shelf: ${stock.on_hand}. ` +
    `Median ${Math.round(times[BUYERS / 2])}ms, 95th percentile ${Math.round(times[Math.floor(BUYERS * 0.95)])}ms.`);
  if (count(201) !== UNITS || count(409) !== BUYERS - UNITS || stock.on_hand !== 0) process.exitCode = 1;

  // Leave nothing behind in the shop listing.
  await client.query('update products set active = false where id = $1', [product.id]);
} finally {
  await client.end();
  api.kill();
}
