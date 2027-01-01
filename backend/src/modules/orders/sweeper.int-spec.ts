import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { startApp, type TestApp } from '../../../test/app.js';
import { DATABASE } from '../../database/database.module.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrdersService } from './orders.service.js';
import { Sweeper } from './sweeper.js';

describe('knowing when there is background work', () => {
  let t: TestApp;
  beforeAll(async () => (t = await startApp()));
  beforeEach(() => t.reset());
  afterAll(() => t.close());

  const order = (status: string, paymentStatus: string) => t.db.execute(sql`
    with u as (insert into users (name, email, password_hash) values ('A', ${`${status}@example.com`}, 'x') returning id)
    insert into orders (user_id, status, payment_method, payment_status, items_total, delivery_fee, total, address, idempotency_key)
    select id, ${status}, 'online', ${paymentStatus}, 1, 0, 1, '{}'::jsonb, ${status} from u`);

  it.each([
    ['pending_payment', 'unpaid', true],
    ['cancelled', 'refund_pending', true],
    ['placed', 'paid', false],
  ])('%s / %s order waits: %s', async (status, paymentStatus, waits) => {
    await order(status, paymentStatus);
    expect(await t.app.get(OrdersService).hasPending()).toBe(waits);
  });

  it('counts unsent email until it is given up on', async () => {
    // Tests run with email switched off.
    const mail = new NotificationsService(t.app.get(DATABASE), { mail: { transport: 'smtp' } } as never);
    expect(await mail.hasPending()).toBe(false);
    await mail.queue(t.db, 'a@example.com', 's', 'b');
    expect(await mail.hasPending()).toBe(true);
    await t.db.execute(sql`update outbox set attempts = 5`);
    expect(await mail.hasPending()).toBe(false);
  });

  it('is woken by changes, not by reading', async () => {
    const nudge = vi.spyOn(t.app.get(Sweeper), 'nudge');
    await t.agent().get('/api/v1/products').expect(200);
    expect(nudge).not.toHaveBeenCalled();
    await t.agent().post('/api/v1/auth/logout');
    await vi.waitFor(() => expect(nudge).toHaveBeenCalled());
  });
});
