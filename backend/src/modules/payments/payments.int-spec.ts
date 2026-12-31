import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { address, startApp, type Agent, type TestApp } from '../../../test/app.js';
import { Sweeper } from '../orders/sweeper.js';
import { PAYMENT_GATEWAY } from './payment-gateway.js';
import { TestGateway } from './test-gateway.js';

/** Behaves like a real gateway at checkout: the browser brings back a signature. */
class SigningGateway extends TestGateway {
  refundsFail = false;
  override verifyCheckout(_order?: string, _payment?: string, signature?: string) {
    return signature === 'good';
  }
  override async refund() {
    if (this.refundsFail) throw new Error('gateway down');
  }
}

describe('payments and checkout recovery', () => {
  const gateway = new SigningGateway();
  let t: TestApp;
  let owner: Agent;
  let customer: Agent;
  let key = 0;
  beforeAll(async () => (t = await startApp([[PAYMENT_GATEWAY, gateway]])));
  beforeEach(async () => {
    gateway.refundsFail = false;
    await t.reset();
    owner = await t.owner();
    customer = await t.customer();
  });
  afterAll(() => t.close());

  const add = (id: string) => customer.put('/api/v1/cart').send({ variantId: id, qty: 1 }).expect(200);
  const order = (paymentMethod: 'cod' | 'online') =>
    customer.post('/api/v1/orders').send({ address, paymentMethod, idempotencyKey: `pay-key-${++key}` });
  const get = async (id: string) => (await customer.get(`/api/v1/orders/${id}`).expect(200)).body;
  const verify = (orderId: string, signature: string) =>
    customer.post('/api/v1/payments/verify').send({ orderId, gatewayPaymentId: 'pay_1', signature });

  it('refunds a verified payment that arrives after the order was cancelled', async () => {
    await add(await t.product(owner, 1));
    const id = (await order('online').expect(201)).body.order.id;
    await customer.post(`/api/v1/orders/${id}/cancel`).expect(201);
    await verify(id, 'forged').expect(400);
    await verify(id, 'good').expect(201);
    expect(await get(id)).toMatchObject({ status: 'cancelled', paymentStatus: 'refund_pending' });
  });

  it('lets a customer who went back from the payment page check out again', async () => {
    const variant = await t.product(owner, 1);
    await add(variant);
    const first = (await order('online').expect(201)).body.order.id;
    expect((await customer.get('/api/v1/cart')).body.items[0].available).toBe(1);
    const second = (await order('online').expect(201)).body.order.id;
    expect((await get(first)).status).toBe('expired');
    expect((await get(second)).status).toBe('pending_payment');
    expect(await t.stock(variant)).toEqual({ onHand: 1, held: 1 });
  });

  it('drops an item the owner has hidden, so the rest can still be bought', async () => {
    const keep = await t.product(owner, 5, { name: 'Keep' });
    const hide = await t.product(owner, 5, { name: 'Hide' });
    await add(keep);
    await add(hide);
    await t.db.execute(sql`update products set active = false where name = 'Hide'`);
    expect((await customer.get('/api/v1/cart')).body.items).toHaveLength(1);
    await order('cod').expect(201);
  });

  it('keeps a failed refund pending and counts the attempt', async () => {
    await add(await t.product(owner, 1));
    const id = (await order('online').expect(201)).body.order.id;
    await verify(id, 'good').expect(201);
    await customer.post(`/api/v1/orders/${id}/cancel`).expect(201);
    gateway.refundsFail = true;
    await t.app.get(Sweeper).run();
    const { rows } = await t.db.execute(sql`select refund_attempts from orders where id = ${id}`);
    expect(rows[0]).toMatchObject({ refund_attempts: 1 });
    expect((await get(id)).paymentStatus).toBe('refund_pending');
  });
});
