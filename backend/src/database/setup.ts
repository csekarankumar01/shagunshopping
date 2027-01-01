// First set-up of a real shop: the tables, the owner and the catalogue. Safe to run again.
import 'reflect-metadata';
import { fileURLToPath } from 'node:url';
import { NestFactory } from '@nestjs/core';
import { eq } from 'drizzle-orm';
import { AppModule } from '../app.module.js';
import { loadEnvFile } from '../config/load-env-file.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { createOwner } from '../modules/identity/create-owner.js';
import type { Database, Tx } from './database.js';
import { DATABASE } from './database.module.js';
import { importCatalogue, readCatalogue, type Item } from './import-catalogue.js';
import { runMigrations } from './migrate.js';
import { users } from './schema/index.js';

type Owner = { name: string; email: string; password: string };

export async function setUpShop(db: Tx, catalog: CatalogService, items: Item[], owner: Owner) {
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.role, 'owner')).limit(1);
  // An existing owner keeps their password, and their catalogue is theirs to manage.
  if (existing) return 0;
  if (owner.password.length < 12) throw new Error('OWNER_PASSWORD needs at least 12 characters');
  if (!owner.email.includes('@')) throw new Error('OWNER_EMAIL is not set');
  const added = await importCatalogue(catalog, items);
  // Last, so an interrupted run is picked up by the next one.
  await createOwner(db, owner);
  return added;
}

// `npm run db:setup` runs this file directly.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  loadEnvFile();
  await runMigrations(process.env.DATABASE_URL!);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  const added = await setUpShop(app.get<Database>(DATABASE).db, app.get(CatalogService), await readCatalogue(), {
    name: 'Shop Owner', email: process.env.OWNER_EMAIL ?? '', password: process.env.OWNER_PASSWORD ?? '',
  });
  await app.close();
  console.log(`Set-up done. Products added: ${added}`);
}
