import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { address, startApp, type TestApp } from '../../../test/app.js';

describe('identity', () => {
  let t: TestApp;
  beforeAll(async () => (t = await startApp()));
  beforeEach(() => t.reset());
  afterAll(() => t.close());

  const account = { name: 'Asha', email: 'asha@example.com', password: 'longenough' };

  it('signs in only after the emailed code is confirmed', async () => {
    const client = t.agent();
    await client.post('/api/v1/auth/register').send(account).expect(201);
    await client.post('/api/v1/auth/login').send(account).expect(403);
    await client.post('/api/v1/auth/verify').send({ email: account.email, code: await t.latestCode(account.email) }).expect(200);
    const me = await client.get('/api/v1/auth/me').expect(200);
    expect(me.body.user).toMatchObject({ email: account.email, role: 'customer' });
    expect(JSON.stringify(me.body)).not.toContain('passwordHash');
  });

  it('stops accepting a code after five wrong tries', async () => {
    const client = t.agent();
    await client.post('/api/v1/auth/register').send(account).expect(201);
    const code = await t.latestCode(account.email);
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) await client.post('/api/v1/auth/verify').send({ email: account.email, code: wrong }).expect(400);
    await client.post('/api/v1/auth/verify').send({ email: account.email, code }).expect(400);
  });

  it('does not reveal or change an existing account when registering again', async () => {
    await t.customer();
    await t.agent().post('/api/v1/auth/register').send({ ...account, password: 'attacker-pass' }).expect(201);
    await t.agent().post('/api/v1/auth/login').send({ ...account, password: 'attacker-pass' }).expect(401);
  });

  it('resets a forgotten password and ends old sessions', async () => {
    const old = await t.customer();
    await t.agent().post('/api/v1/auth/forgot').send({ email: account.email }).expect(200);
    const code = await t.latestCode(account.email);
    await t.agent().post('/api/v1/auth/reset').send({ email: account.email, code, password: 'brand-new-pass' }).expect(200);
    expect((await old.get('/api/v1/auth/me')).body.user).toBeNull();
    await t.agent().post('/api/v1/auth/login').send({ ...account, password: 'brand-new-pass' }).expect(200);
  });

  it('keeps owner endpoints from visitors and customers', async () => {
    await t.agent().get('/api/v1/owner/dashboard').expect(401);
    const client = await t.customer();
    await client.get('/api/v1/owner/dashboard').expect(403);
  });

  it('refuses changes sent from another website', async () => {
    const client = await t.customer();
    await client.post('/api/v1/addresses').set('Origin', 'http://evil.test').send(address).expect(403);
  });

  it('keeps each customer to their own addresses', async () => {
    const first = await t.customer();
    const second = await t.customer('meera@example.com');
    const saved = await first.post('/api/v1/addresses').send(address).expect(201);
    await second.delete(`/api/v1/addresses/${saved.body.id}`).expect(404);
    expect((await first.get('/api/v1/addresses')).body).toHaveLength(1);
  });
});
