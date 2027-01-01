import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from '../../../test/app.js';
import { loadConfig } from '../../config/load-config.js';
import { DATABASE } from '../../database/database.module.js';
import { NotificationsService } from './notifications.service.js';

describe('email that cannot be sent', () => {
  let t: TestApp;
  beforeAll(async () => (t = await startApp()));
  beforeEach(() => t.reset());
  afterAll(() => t.close());

  it('is retried later rather than given up on within seconds', async () => {
    const config = loadConfig({ ...process.env, NODE_ENV: 'development', SMTP_PORT: '1' });
    const service = new NotificationsService(t.app.get(DATABASE), config);
    await service.queue(t.db, 'asha@example.com', 'Hello', 'Body');
    const attempts = async () => (await t.db.execute<{ attempts: number }>(sql`select attempts from outbox`)).rows[0]!.attempts;
    for (let i = 0; i < 5; i++) await service.deliver();
    expect(await attempts()).toBe(1);
    await t.db.execute(sql`update outbox set created_at = now() - interval '2 minutes'`);
    await service.deliver();
    expect(await attempts()).toBe(2);
  });
});
