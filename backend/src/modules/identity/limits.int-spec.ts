import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { startApp, type TestApp } from '../../../test/app.js';

describe('sign-in limits', () => {
  let t: TestApp;
  beforeAll(async () => {
    process.env.RATE_LIMIT = 'on';
    t = await startApp();
  });
  afterAll(async () => {
    delete process.env.RATE_LIMIT;
    await t.close();
  });

  it('cannot be escaped by respelling the address or faking the client address', async () => {
    const attempt = (path: string, ip: string) =>
      t.agent().post(path).set('X-Forwarded-For', ip).send({ email: 'victim@example.com', password: 'guess' });
    for (let i = 0; i < 10; i++) await attempt('/api/v1/auth/login', `10.0.0.${i}`).expect(401);
    await attempt('/api/v1/auth/login', '10.0.1.1').expect(429);
    await attempt('/api/v1/auth/LOGIN/', '10.0.1.2').expect(429);
  });

  it('sends a sign-up code again only three times an hour for one email', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const resend = (email: string) => t.agent().post('/api/v1/auth/resend').send({ email });
      for (let i = 0; i < 3; i++) await resend('new@example.com').expect(200);
      vi.advanceTimersByTime(20 * 60_000);
      const refused = await resend('new@example.com').expect(429);
      expect(refused.body.message).toContain('3 codes an hour');
      await resend('other@example.com').expect(200);
      vi.advanceTimersByTime(41 * 60_000);
      await resend('new@example.com').expect(200);
    } finally {
      vi.useRealTimers();
    }
  });
});
