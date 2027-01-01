import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from '../../test/app.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { setUpShop } from './setup.js';

const item = {
  name: 'Wash', brand: 'Foxtale', category: 'Body Care' as const, description: '', size: '250 ml', ingredients: '',
  howToUse: '', featured: false, images: [], mrp: 399, price: 345, stock: 10,
};
const owner = { name: 'Shop Owner', email: 'boss@example.com', password: 'a-long-password' };

describe('first set-up of a real shop', () => {
  let t: TestApp;
  beforeAll(async () => (t = await startApp()));
  beforeEach(() => t.reset());
  afterAll(() => t.close());

  const run = (who = owner) => setUpShop(t.db, t.app.get(CatalogService), [item], who);
  const signIn = (password: string) => t.agent().post('/api/v1/auth/login').send({ email: owner.email, password });

  it('creates the owner and the catalogue, without made-up barcodes', async () => {
    await run();
    await signIn(owner.password).expect(200);
    const { rows } = await t.db.execute(sql`select barcode, price from variants`);
    expect(rows).toEqual([{ barcode: null, price: 34500 }]);
  });

  it('changes nothing when run again', async () => {
    await run();
    await run({ ...owner, password: 'a-different-password' });
    await signIn(owner.password).expect(200);
    expect((await t.db.execute(sql`select 1 from products`)).rows).toHaveLength(1);
  });

  it('refuses a weak owner password', async () => {
    await expect(run({ ...owner, password: 'short' })).rejects.toThrow('12');
  });
});
