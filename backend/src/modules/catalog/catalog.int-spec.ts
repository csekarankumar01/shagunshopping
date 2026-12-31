import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startApp, type Agent, type TestApp } from '../../../test/app.js';

describe('catalog and stock', () => {
  let t: TestApp;
  let owner: Agent;
  beforeAll(async () => (t = await startApp()));
  beforeEach(async () => {
    await t.reset();
    owner = await t.owner();
  });
  afterAll(() => t.close());

  const names = async (query: string) =>
    (await t.agent().get(`/api/v1/products?${query}`).expect(200)).body.products.map((p: { name: string }) => p.name);

  it('finds a product despite a typing mistake', async () => {
    await t.product(owner, 5, { name: 'Sunscreen Gel' });
    await t.product(owner, 5, { name: 'Lip Balm', category: 'Makeup' });
    expect(await names('q=sunscren')).toEqual(['Sunscreen Gel']);
  });

  it('filters by category and skin type, and hides inactive products', async () => {
    await t.product(owner, 5, { name: 'Oily Wash' });
    await t.product(owner, 5, { name: 'Dry Cream', skinTypes: ['Dry'] });
    await t.product(owner, 5, { name: 'Old Stock', active: false });
    expect(await names('category=Skincare&skin=Dry')).toEqual(['Dry Cream']);
    expect(await names('')).not.toContain('Old Stock');
  });

  it('refuses a price above MRP', async () => {
    await owner
      .post('/api/v1/owner/products')
      .send({ name: 'X', brand: 'Y', category: 'Skincare', variants: [{ label: 'One', mrp: 100, price: 200 }] })
      .expect(400);
  });

  it('does not let an adjustment take stock below zero', async () => {
    const variantId = await t.product(owner, 3);
    await owner.post('/api/v1/owner/stock/adjust').send({ variantId, delta: -4 }).expect(409);
    await owner.post('/api/v1/owner/stock/adjust').send({ variantId, delta: 2 }).expect(201);
    expect(await t.stock(variantId)).toEqual({ onHand: 5, held: 0 });
  });

  it('accepts a real image upload and refuses a disguised file', async () => {
    const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
    const reply = await owner.post('/api/v1/owner/uploads').attach('file', png, 'a.png').expect(201);
    await t.agent().get(reply.body.url).expect(200);
    await owner.post('/api/v1/owner/uploads').attach('file', Buffer.from('<script>'), 'b.png').expect(400);
  });

  it('explains a barcode clash, and lets two barcodes be swapped', async () => {
    const body = (a: string, b: string) => ({
      name: 'Tint', brand: 'G', category: 'Makeup',
      variants: [{ label: 'A', mrp: 100, price: 100, barcode: a }, { label: 'B', mrp: 100, price: 100, barcode: b }],
    });
    const made = (await owner.post('/api/v1/owner/products').send(body('111', '222')).expect(201)).body;
    await owner.post('/api/v1/owner/products').send(body('111', '333')).expect(409);
    const swapped = body('222', '111');
    swapped.variants = swapped.variants.map((v, i) => ({ ...v, id: made.variants[i].id }));
    await owner.put(`/api/v1/owner/products/${made.id}`).send(swapped).expect(200);
  });

  it('keeps every photo link and the product details, and lists featured picks', async () => {
    const images = ['https://res.cloudinary.com/demo/a.jpg', 'https://m.media-amazon.com/images/I/b.jpg'];
    await t.product(owner, 5, { name: 'Plain' });
    await t.product(owner, 5, { name: 'Picked', images, featured: true, size: '75 g', ingredients: 'Clay', howToUse: 'Rinse' });
    const listed = (await t.agent().get('/api/v1/products?featured=true').expect(200)).body.products;
    expect(listed).toMatchObject([{ name: 'Picked', image: images[0], hoverImage: images[1], size: '75 g' }]);
    const page = (await t.agent().get(`/api/v1/products/${listed[0].slug}`).expect(200)).body.product;
    expect(page).toMatchObject({ images, size: '75 g', ingredients: 'Clay', howToUse: 'Rinse' });
  });

  it('gives a card no hover photo when the product has only one', async () => {
    await t.product(owner, 5, { images: ['https://res.cloudinary.com/demo/a.jpg'] });
    const [card] = (await t.agent().get('/api/v1/products').expect(200)).body.products;
    expect(card).toMatchObject({ image: 'https://res.cloudinary.com/demo/a.jpg', hoverImage: null });
  });
});
