import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { address, startApp, type Agent, type TestApp } from '../../../test/app.js';

describe('checkouts that replace each other’s items', () => {
  let t: TestApp;
  beforeAll(async () => (t = await startApp()));
  beforeEach(() => t.reset());
  afterAll(() => t.close());

  it('do not deadlock', async () => {
    const owner = await t.owner();
    const a = await t.product(owner, 100, { name: 'A' });
    const b = await t.product(owner, 100, { name: 'B' });
    const first = await t.customer('one@example.com');
    const second = await t.customer('two@example.com');
    let key = 0;
    const set = (c: Agent, variantId: string, qty: number) => c.put('/api/v1/cart').send({ variantId, qty }).expect(200);
    const order = (c: Agent) => c.post('/api/v1/orders').send({ address, paymentMethod: 'online', idempotencyKey: `crossed-${++key}` });
    const statuses: number[] = [];
    for (let round = 0; round < 15; round++) {
      // Each holds one item, then checks out again wanting the other's.
      for (const [c, held, wanted] of [[first, a, b], [second, b, a]] as const) {
        await set(c, wanted, 0);
        await set(c, held, 1);
        await order(c).expect(201);
        await set(c, held, 0);
        await set(c, wanted, 1);
      }
      statuses.push(...(await Promise.all([order(first), order(second)])).map((r) => r.status));
    }
    expect(statuses.filter((s) => s !== 201)).toEqual([]);
  });
});
