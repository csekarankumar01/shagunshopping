import { readFile } from 'node:fs/promises';
import type { ProductInput } from '@shagun/shared';
import type { CatalogService } from '../modules/catalog/catalog.service.js';

/** A product as listed in catalog.json: prices in rupees. */
export type Item = Omit<ProductInput, 'variants' | 'skinTypes' | 'active'> & { mrp: number; price: number; stock: number };

// The same place from src/database and from dist/database.
export const readCatalogue = async (): Promise<Item[]> =>
  JSON.parse(await readFile(new URL('../../src/database/catalog.json', import.meta.url), 'utf8'));

/** Adds the products not already there and returns how many. `barcode` gives made-up ones for demos. */
export async function importCatalogue(catalog: CatalogService, items: Item[], barcode?: (index: number) => string) {
  const existing = new Set((await catalog.ownerList()).map((p) => `${p.brand} ${p.name}`));
  let added = 0;
  // Oldest first, so "newest" lists them in the live shop's order.
  for (const [index, item] of [...items].reverse().entries()) {
    if (existing.has(`${item.brand} ${item.name}`)) continue;
    const { mrp, price, stock, ...fields } = item;
    await catalog.create({
      ...fields,
      skinTypes: [],
      active: true,
      variants: [{
        label: item.size || 'Standard', shadeHex: null, mrp: mrp * 100, price: price * 100, openingStock: stock,
        barcode: barcode?.(index) ?? null,
      }],
    });
    added++;
  }
  return added;
}
