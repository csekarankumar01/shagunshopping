import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from '../../../test/app.js';

describe('proving who owns an email', () => {
  let t: TestApp;
  beforeAll(async () => (t = await startApp()));
  beforeEach(() => t.reset());
  afterAll(() => t.close());

  const email = 'asha@example.com';
  const register = (password: string) =>
    t.agent().post('/api/v1/auth/register').send({ name: 'Asha', email, password }).expect(201);
  const verify = async (password: string) =>
    t.agent().post('/api/v1/auth/verify').send({ email, password, code: await t.latestCode(email) });

  it('never activates an account with a password someone else chose for it', async () => {
    await register('victim-password');
    await register('attacker-password');
    expect((await verify('victim-password')).status).toBe(400);
    await t.agent().post('/api/v1/auth/login').send({ email, password: 'attacker-password' }).expect(403);
  });

  it('does not accept a password reset code as a sign-in code', async () => {
    await register('victim-password');
    await t.agent().post('/api/v1/auth/forgot').send({ email }).expect(200);
    expect((await verify('victim-password')).status).toBe(400);
  });

  it('does not accept a sign-up code to change the password', async () => {
    await register('victim-password');
    const code = await t.latestCode(email);
    await t.agent().post('/api/v1/auth/reset').send({ email, code, password: 'another-password' }).expect(400);
  });
});
