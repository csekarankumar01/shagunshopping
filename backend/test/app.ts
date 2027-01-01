import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { loadConfig } from '../src/config/load-config.js';
import { configureApp } from '../src/configure-app.js';
import { DATABASE } from '../src/database/database.module.js';
import type { Database } from '../src/database/database.js';
import { runMigrations } from '../src/database/migrate.js';
import { createOwner } from '../src/modules/identity/create-owner.js';
import { testDatabaseUrl } from './test-database.js';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = testDatabaseUrl();
process.env.FRONTEND_ORIGIN = 'http://localhost:3000';
delete process.env.RAZORPAY_KEY_ID;

export type TestApp = Awaited<ReturnType<typeof startApp>>;
export type Agent = ReturnType<typeof request.agent>;

export async function startApp(overrides: [token: symbol, value: object][] = []) {
  await runMigrations(testDatabaseUrl());
  const builder = Test.createTestingModule({ imports: [AppModule] });
  for (const [token, value] of overrides) builder.overrideProvider(token).useValue(value);
  const module = await builder.compile();
  const app: INestApplication = module.createNestApplication({ logger: false, rawBody: true });
  configureApp(app, loadConfig(process.env));
  await app.init();
  const database = app.get<Database>(DATABASE);
  const { db } = database;

  const reset = () =>
    db.execute(sql`truncate users, sessions, addresses, products, variants, stock_levels, stock_holds,
      stock_movements, cart_items, orders, order_items, counter_sales, counter_sale_items, outbox
      restart identity cascade`);

  const agent = () => request.agent(app.getHttpServer());

  const latestCode = async (email: string) => {
    const { rows } = await db.execute<{ body: string }>(
      sql`select body from outbox where recipient = ${email} order by id desc limit 1`,
    );
    return /\b\d{6}\b/.exec(rows[0]?.body ?? '')?.[0] ?? '';
  };

  const customer = async (email = 'asha@example.com') => {
    const client = agent();
    await client.post('/api/v1/auth/register').send({ name: 'Asha', email, password: 'longenough' }).expect(201);
    await client.post('/api/v1/auth/verify').send({ email, password: 'longenough', code: await latestCode(email) }).expect(200);
    return client;
  };

  const owner = async () => {
    await createOwner(db, { name: 'Owner', email: 'owner@example.com', password: 'owner-password' });
    const client = agent();
    await client.post('/api/v1/auth/login').send({ email: 'owner@example.com', password: 'owner-password' }).expect(200);
    return client;
  };

  /** Creates a product with one variant through the owner API and returns the variant id. */
  const product = async (asOwner: Agent, stock: number, over: Record<string, unknown> = {}, price = 30000) => {
    const reply = await asOwner
      .post('/api/v1/owner/products')
      .send({
        name: 'Rose Face Wash', brand: 'Gulmohar', category: 'Skincare', skinTypes: ['Oily'],
        variants: [{ label: '100 ml', mrp: price + 5000, price, openingStock: stock }],
        ...over,
      })
      .expect(201);
    return reply.body.variants[0].id as string;
  };

  const stock = async (variantId: string) => {
    const { rows } = await db.execute<{ on_hand: number; held: number }>(
      sql`select on_hand, held from stock_levels where variant_id = ${variantId}`,
    );
    return { onHand: rows[0]!.on_hand, held: rows[0]!.held };
  };

  return { app, db, reset, agent, latestCode, customer, owner, product, stock, close: () => app.close() };
}

export const address = {
  fullName: 'Asha', phone: '9876543210', line1: '1 Abu Lane', city: 'Meerut', state: 'UP', pincode: '250001',
};
