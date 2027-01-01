import { afterAll, beforeAll, describe, it } from 'vitest';
import { startApp, type TestApp } from '../../../test/app.js';

describe('sign-in limits behind the website', () => {
  let t: TestApp;
  beforeAll(async () => {
    process.env.RATE_LIMIT = 'on';
    t = await startApp();
  });
  afterAll(async () => {
    delete process.env.RATE_LIMIT;
    await t.close();
  });

  const post = (path: string, email: string, ip?: string) => {
    const request = t.agent().post(`/api/v1/auth/${path}`);
    if (ip) request.set('X-Forwarded-For', ip);
    return request.send({ email, password: 'guess' });
  };

  // The website forwards from this machine without adding the visitor's address.
  it('does not let one busy quarter hour of visitors lock everyone out', async () => {
    for (let i = 0; i < 40; i++) await post('login', `visitor${i}@example.com`).expect(401);
  });

  it('does not treat a hosting proxy as one visitor', async () => {
    for (let i = 0; i < 40; i++) await post('register', `p${i}@example.com`, '10.201.3.4').expect(400);
  });

  it('still limits one known client address', async () => {
    for (let i = 0; i < 30; i++) await post('forgot', `a${i}@example.com`, '203.0.113.9').expect(200);
    await post('forgot', 'a30@example.com', '203.0.113.9').expect(429);
  });

  it('has a ceiling that faked addresses cannot get round', async () => {
    for (let i = 0; i < 300; i++) await post('resend', `b${i}@example.com`, `198.51.${i >> 8}.${i % 256}`).expect(200);
    await post('resend', 'b300@example.com', '192.0.2.1').expect(429);
  });
});
