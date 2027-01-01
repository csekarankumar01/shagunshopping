import { afterAll, beforeAll, describe, it } from 'vitest';
import { address, startApp, type TestApp } from '../../test/app.js';

describe('input the database cannot store', () => {
  let t: TestApp;
  beforeAll(async () => (t = await startApp()));
  afterAll(async () => {
    await t.reset();
    await t.close();
  });

  it('is refused politely, not crashed on', async () => {
    await t.reset();
    const customer = await t.customer();
    await t.agent().get('/api/v1/products?q=%00').expect(400);
    await t.agent().get('/api/v1/products/%00').expect(400);
    await customer.post('/api/v1/addresses').send({ ...address, fullName: 'A\u0000B' }).expect(400);
  });
});
