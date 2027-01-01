import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { address, startApp, type Agent, type TestApp } from '../../../test/app.js';
import { Sweeper } from './sweeper.js';

describe('orders, payments and counter', () => {
  let t: TestApp;
  let owner: Agent;
  let customer: Agent;
  let key = 0;
  beforeAll(async () => (t = await startApp()));
  beforeEach(async () => {
    await t.reset();
    owner = await t.owner();
    customer = await t.customer();
  });
  afterAll(() => t.close());

  const add = (client: Agent, variantId: string, qty = 1) =>
    client.put('/api/v1/cart').send({ variantId, qty }).expect(200);
  const order = (client: Agent, paymentMethod: 'cod' | 'online', idempotencyKey = `key-${++key}-abcdef`) =>
    client.post('/api/v1/orders').send({ address, paymentMethod, idempotencyKey });
  const buy = async (variantId: string, method: 'cod' | 'online', qty = 1) => {
    await add(customer, variantId, qty);
    return (await order(customer, method).expect(201)).body.order.id as string;
  };
  const pay = (id: string, outcome: 'success' | 'failure' = 'success') =>
    customer.post(`/api/v1/payments/test/${id}`).send({ outcome }).expect(201);
  const get = async (id: string) => (await customer.get(`/api/v1/orders/${id}`).expect(200)).body;
  const sweep = () => t.app.get(Sweeper).run();
  const timeOut = (id: string) => t.db.execute(sql`update orders set expires_at = now() - interval '1 minute' where id = ${id}`);

  it('computes the total on the server and takes COD stock at once', async () => {
    const variant = await t.product(owner, 5);
    const id = await buy(variant, 'cod', 2);
    expect(await get(id)).toMatchObject({ status: 'placed', itemsTotal: 60000, deliveryFee: 4900, total: 64900 });
    expect(await t.stock(variant)).toEqual({ onHand: 3, held: 0 });
  });

  it('refuses COD above the limit', async () => {
    const variant = await t.product(owner, 5, {}, 260000);
    await add(customer, variant);
    await order(customer, 'cod').expect(400);
  });

  it('holds stock for an online order and sells it on payment', async () => {
    const variant = await t.product(owner, 1);
    const id = await buy(variant, 'online');
    expect(await t.stock(variant)).toEqual({ onHand: 1, held: 1 });
    await pay(id);
    expect(await get(id)).toMatchObject({ status: 'placed', paymentStatus: 'paid' });
    expect(await t.stock(variant)).toEqual({ onHand: 0, held: 0 });
    expect((await customer.get('/api/v1/cart')).body.items).toHaveLength(0);
  });

  it('releases the hold when payment fails or times out', async () => {
    const variant = await t.product(owner, 2);
    const failed = await buy(variant, 'online');
    await pay(failed, 'failure');
    const late = await buy(variant, 'online');
    await timeOut(late);
    await sweep();
    expect((await get(failed)).status).toBe('expired');
    expect((await get(late)).status).toBe('expired');
    expect(await t.stock(variant)).toEqual({ onHand: 2, held: 0 });
  });

  it('sells on a late payment if stock is still free, otherwise refunds', async () => {
    const variant = await t.product(owner, 1);
    const first = await buy(variant, 'online');
    await timeOut(first);
    await sweep();
    await pay(first);
    expect(await get(first)).toMatchObject({ status: 'placed', paymentStatus: 'paid' });

    await owner.post('/api/v1/owner/stock/adjust').send({ variantId: variant, delta: 1 });
    const second = await buy(variant, 'online');
    await timeOut(second);
    await sweep();
    await owner.post('/api/v1/owner/counter-sales')
      .send({ items: [{ variantId: variant, qty: 1 }], paymentMode: 'cash', idempotencyKey: 'counter-0001' }).expect(201);
    await pay(second);
    await sweep();
    expect(await get(second)).toMatchObject({ status: 'expired', paymentStatus: 'refunded' });
  });

  it('refunds a payment that arrives after the customer cancelled', async () => {
    const variant = await t.product(owner, 1);
    const id = await buy(variant, 'online');
    await customer.post(`/api/v1/orders/${id}/cancel`).expect(201);
    await pay(id);
    await sweep();
    expect(await get(id)).toMatchObject({ status: 'cancelled', paymentStatus: 'refunded' });
    expect(await t.stock(variant)).toEqual({ onHand: 1, held: 0 });
  });

  it('counts a repeated payment message once', async () => {
    const variant = await t.product(owner, 3);
    const id = await buy(variant, 'online');
    await Promise.all([pay(id), pay(id), pay(id)]);
    expect(await t.stock(variant)).toEqual({ onHand: 2, held: 0 });
  });

  it('places one order for a double-clicked button', async () => {
    const variant = await t.product(owner, 5);
    await add(customer, variant);
    const replies = await Promise.all([order(customer, 'cod', 'same-key-123'), order(customer, 'cod', 'same-key-123')]);
    expect(new Set(replies.map((r) => r.body.order.id)).size).toBe(1);
    expect(await t.stock(variant)).toEqual({ onHand: 4, held: 0 });
  });

  it('takes nothing when one item of an order has run out', async () => {
    const plenty = await t.product(owner, 5, { name: 'Plenty' });
    const scarce = await t.product(owner, 1, { name: 'Scarce' });
    await add(customer, plenty);
    await add(customer, scarce);
    await owner.post('/api/v1/owner/stock/adjust').send({ variantId: scarce, delta: -1 });
    await order(customer, 'cod').expect(409);
    expect(await t.stock(plenty)).toEqual({ onHand: 5, held: 0 });
  });

  it('returns stock when the owner or customer cancels, only once', async () => {
    const variant = await t.product(owner, 4);
    const mine = await buy(variant, 'cod');
    const theirs = await buy(variant, 'online');
    await pay(theirs);
    await customer.post(`/api/v1/orders/${mine}/cancel`).expect(201);
    await customer.post(`/api/v1/orders/${mine}/cancel`).expect(409);
    await owner.post(`/api/v1/owner/orders/${theirs}/status`).send({ status: 'cancelled' }).expect(201);
    await sweep();
    expect(await t.stock(variant)).toEqual({ onHand: 4, held: 0 });
    expect((await get(theirs)).paymentStatus).toBe('refunded');
  });

  it('moves an order through its statuses only in order', async () => {
    const variant = await t.product(owner, 1);
    const id = await buy(variant, 'cod');
    const to = (status: string) => owner.post(`/api/v1/owner/orders/${id}/status`).send({ status });
    await to('delivered').expect(409);
    await to('packed').expect(201);
    await to('shipped').expect(201);
    await customer.post(`/api/v1/orders/${id}/cancel`).expect(409);
    await to('delivered').expect(201);
    expect((await get(id)).paymentStatus).toBe('paid');
  });

  it('will not sell held units at the counter', async () => {
    const variant = await t.product(owner, 1);
    await buy(variant, 'online');
    await owner.post('/api/v1/owner/counter-sales')
      .send({ items: [{ variantId: variant, qty: 1 }], paymentMode: 'upi', idempotencyKey: 'counter-0002' }).expect(409);
  });

  it('hides an order from other customers', async () => {
    const variant = await t.product(owner, 1);
    const id = await buy(variant, 'cod');
    const other = await t.customer('meera@example.com');
    await other.get(`/api/v1/orders/${id}`).expect(404);
    await other.post(`/api/v1/orders/${id}/cancel`).expect(404);
  });

  it('sells exactly the units there are to many buyers at once', async () => {
    const variant = await t.product(owner, 3);
    const buyers = await Promise.all(Array.from({ length: 12 }, (_, i) => t.customer(`b${i}@example.com`)));
    for (const buyer of buyers) await add(buyer, variant);
    const replies = await Promise.all(buyers.map((b) => order(b, 'cod')));
    expect(replies.filter((r) => r.status === 201)).toHaveLength(3);
    expect(replies.filter((r) => r.status === 409)).toHaveLength(9);
    expect(await t.stock(variant)).toEqual({ onHand: 0, held: 0 });
  });

  it('reports the day on the owner dashboard', async () => {
    const variant = await t.product(owner, 3);
    await buy(variant, 'cod');
    const reply = await owner.get('/api/v1/owner/dashboard').expect(200);
    expect(reply.body).toMatchObject({ toPack: 1, onlineToday: 34900 });
    expect(reply.body.lowStock).toHaveLength(1);
  });

  it('gives free delivery from 1199 rupees online but not yet on cash on delivery', async () => {
    const variant = await t.product(owner, 9, { name: 'Twelve hundred' }, 120000);
    const place = async (paymentMethod: string) => {
      await customer.put('/api/v1/cart').send({ variantId: variant, qty: 1 }).expect(200);
      const reply = await customer.post('/api/v1/orders')
        .send({ address, paymentMethod, idempotencyKey: `delivery-${paymentMethod}` }).expect(201);
      return reply.body.order;
    };
    expect((await customer.put('/api/v1/cart').send({ variantId: variant, qty: 1 })).body)
      .toMatchObject({ deliveryFee: 0, total: 120000, codDeliveryFee: 4900, codTotal: 124900 });
    expect(await place('online')).toMatchObject({ deliveryFee: 0, total: 120000 });
    expect(await place('cod')).toMatchObject({ deliveryFee: 4900, total: 124900 });
  });

  it('tells the bag from which totals delivery is free', async () => {
    const reply = await t.agent().post('/api/v1/cart/preview').send({ items: [] }).expect(200);
    expect(reply.body.freeDelivery).toEqual({ online: 119900, cod: 149900 });
  });
});
