// Demo data: an owner account and the shop's catalogue. Never for production.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { sql } from 'drizzle-orm';
import { AppModule } from '../app.module.js';
import { loadEnvFile } from '../config/load-env-file.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { createOwner } from '../modules/identity/create-owner.js';
import type { Database } from './database.js';
import { DATABASE } from './database.module.js';
import { importCatalogue, readCatalogue } from './import-catalogue.js';
import { products } from './schema/index.js';

loadEnvFile();
if (process.env.NODE_ENV === 'production') throw new Error('Demo data must not be loaded in production');

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const { db } = app.get<Database>(DATABASE);
const catalog = app.get(CatalogService);

const email = process.env.SEED_OWNER_EMAIL ?? 'owner@shagun.local';
const password = process.env.SEED_OWNER_PASSWORD ?? 'owner-demo-123';
await createOwner(db, { name: 'Shop Owner', email, password });

// Earlier demo data used invented products with drawn pictures. Hide them; orders may refer to them.
await db.update(products).set({ active: false }).where(sql`${products.images}[1] like '/products/%'`);

const added = await importCatalogue(catalog, await readCatalogue(), (index) => `891${String(index).padStart(7, '0')}`);
await app.close();
console.log(`Added ${added} products. Owner sign-in: ${email}${process.env.SEED_OWNER_PASSWORD ? '' : ` / ${password}`}`);
