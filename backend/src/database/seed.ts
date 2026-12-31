// Demo data: an owner account and the shop's catalogue. Never for production.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { readFile } from 'node:fs/promises';
import { sql } from 'drizzle-orm';
import type { ProductInput } from '@shagun/shared';
import { AppModule } from '../app.module.js';
import { loadEnvFile } from '../config/load-env-file.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { createOwner } from '../modules/identity/create-owner.js';
import type { Database } from './database.js';
import { DATABASE } from './database.module.js';
import { products } from './schema/index.js';

loadEnvFile();
if (process.env.NODE_ENV === 'production') throw new Error('Demo data must not be loaded in production');

// The shop's own catalogue, newest first, with links to its photos.
type Item = Omit<ProductInput, 'variants' | 'skinTypes' | 'active'> & { mrp: number; price: number; stock: number };
const catalogue: Item[] = JSON.parse(
  await readFile(new URL('../../src/database/catalog.json', import.meta.url), 'utf8'),
);

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const { db } = app.get<Database>(DATABASE);
const catalog = app.get(CatalogService);

const email = process.env.SEED_OWNER_EMAIL ?? 'owner@shagun.local';
const password = process.env.SEED_OWNER_PASSWORD ?? 'owner-demo-123';
await createOwner(db, { name: 'Shop Owner', email, password });

// Earlier demo data used invented products with drawn pictures. Hide them; orders may refer to them.
await db.update(products).set({ active: false }).where(sql`${products.images}[1] like '/products/%'`);

const existing = new Set((await catalog.ownerList()).map((p) => `${p.brand} ${p.name}`));
let added = 0;
// Oldest first, so "newest" lists them in the live shop's order.
for (const [index, item] of [...catalogue].reverse().entries()) {
  if (existing.has(`${item.brand} ${item.name}`)) continue;
  const { mrp, price, stock, ...fields } = item;
  await catalog.create({
    ...fields,
    skinTypes: [],
    active: true,
    variants: [{
      label: item.size || 'Standard', shadeHex: null, mrp: mrp * 100, price: price * 100, openingStock: stock,
      barcode: `891${String(index).padStart(7, '0')}`,
    }],
  });
  added++;
}
await app.close();
console.log(`Added ${added} products. Owner sign-in: ${email}${process.env.SEED_OWNER_PASSWORD ? '' : ` / ${password}`}`);
