import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { address, startApp, type Agent, type TestApp } from '../../../test/app.js';
import { Sweeper } from '../orders/sweeper.js';
import { PAYMENT_GATEWAY } from './payment-gateway.js';
import { TestGateway } from './test-gateway.js';

class FlakyGateway extends TestGateway {
  down = false;
  paid: string | null = null;
  override async findPayment() {
    if (this.down) throw new Error('gateway down');
    return this.paid as null;
  }
}

describe('an unreachable payment gateway', () => {
  const gateway = new FlakyGateway();
  let t: TestApp;
  let owner: Agent;
  let customer: Agent;
  beforeAll(async () => (t = await startApp([[PAYMENT_GATEWAY, gateway]])));
  beforeEach(async () => {
    gateway.down = false;
    gateway.paid = null;
    await t.reset();
    owner = await t.owner();
    customer = await t.customer();
  });
  afterAll(() => t.close());

  async function heldOrder(minutesOverdue: number) {
    const variant = await t.product(owner, 1);
    await customer.put('/api/v1/cart').send({ variantId: variant, qty: 1 }).expect(200);
    const reply = await customer.post('/api/v1/orders').send({ address, paymentMethod: 'online', idempotencyKey: 'outage-key-1' }).expect(201);
    const id = reply.body.order.id as string;
    await t.db.execute(sql`update orders set expires_at = now() - make_interval(mins => ${minutesOverdue}) where id = ${id}`);
    gateway.down = true;
    await t.app.get(Sweeper).run();
    return { id, variant };
  }
  const status = async (id: string) => (await customer.get(`/api/v1/orders/${id}`).expect(200)).body;
  const recover = async () => {
    gateway.down = false;
    gateway.paid = 'pay_late';
    await t.app.get(Sweeper).run();
  };

  it('keeps the stock held for a short outage', async () => {
    const { variant } = await heldOrder(1);
    expect(await t.stock(variant)).toEqual({ onHand: 1, held: 1 });
  });

  it('frees the stock in a long outage and still honours a payment that did happen', async () => {
    const { id, variant } = await heldOrder(31);
    expect(await t.stock(variant)).toEqual({ onHand: 1, held: 0 });
    await recover();
    expect(await status(id)).toMatchObject({ status: 'placed', paymentStatus: 'paid' });
    expect(await t.stock(variant)).toEqual({ onHand: 0, held: 0 });
  });

  it('refunds that payment if the freed item was sold meanwhile', async () => {
    const { id, variant } = await heldOrder(31);
    await owner.post('/api/v1/owner/counter-sales')
      .send({ items: [{ variantId: variant, qty: 1 }], paymentMode: 'cash', idempotencyKey: 'counter-outage' }).expect(201);
    await recover();
    expect((await status(id)).paymentStatus).toMatch(/refund/);
    expect(await t.stock(variant)).toEqual({ onHand: 0, held: 0 });
  });
});
