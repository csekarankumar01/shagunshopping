import { randomBytes } from 'node:crypto';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CATEGORIES, SKIN_TYPES, type ProductInput } from '@shagun/shared';
import { and, asc, desc, eq, inArray, ne, or, sql, type SQL } from 'drizzle-orm';
import type { Database, Tx } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';
import { products, variants } from '../../database/schema/index.js';
import { InventoryService } from '../inventory/inventory.service.js';

export type ProductQuery = {
  q?: string; category?: string; brand?: string; skin?: string; sort?: 'new' | 'price_asc' | 'price_desc'; featured?: 'true'; page: number;
};
const PAGE = 12;

@Injectable()
export class CatalogService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly inventory: InventoryService,
  ) {}

  private get db() {
    return this.database.db;
  }

  async list({ q, category, brand, skin, sort, featured, page }: ProductQuery) {
    const text = sql`(${products.name} || ' ' || ${products.brand})`;
    const where: (SQL | undefined)[] = [eq(products.active, true)];
    if (featured) where.push(eq(products.featured, true));
    if (category) where.push(eq(products.category, category));
    if (brand) where.push(eq(products.brand, brand));
    if (skin) where.push(sql`${skin} = any(${products.skinTypes})`);
    // Trigram word similarity tolerates typing mistakes.
    if (q) where.push(or(sql`${text} ilike ${`%${q.replace(/[\\%_]/g, '\\$&')}%`}`, sql`word_similarity(${q}, ${text}) > 0.4`));
    const lowest = sql`(select min(${variants.price}) from ${variants} where ${variants.productId} = ${products.id} and ${variants.active})`;
    const order = sort === 'price_asc' ? asc(lowest) : sort === 'price_desc' ? desc(lowest)
      : q && !sort ? desc(sql`word_similarity(${q}, ${text})`) : desc(products.createdAt);
    const [{ total }] = (await this.db.select({ total: sql<number>`count(*)::int` }).from(products)
      .where(and(...where))) as [{ total: number }];
    const rows = await this.db.select().from(products).where(and(...where))
      .orderBy(order, asc(products.id)).limit(PAGE).offset((page - 1) * PAGE);
    return { products: await this.cards(rows), total, pages: Math.ceil(total / PAGE) };
  }

  private async cards(rows: (typeof products.$inferSelect)[]) {
    const all = await this.variantsOf(rows.map((p) => p.id));
    const stock = await this.inventory.levels(all.map((v) => v.id));
    return rows.map((p) => {
      const own = all.filter((v) => v.productId === p.id && v.active);
      const cheapest = [...own].sort((a, b) => a.price - b.price)[0];
      return {
        id: p.id, slug: p.slug, name: p.name, brand: p.brand, category: p.category, size: p.size,
        image: p.images[0] ?? null, hoverImage: p.images[1] ?? null,
        price: cheapest?.price ?? 0, mrp: cheapest?.mrp ?? 0,
        shades: own.flatMap((v) => (v.shadeHex ? [v.shadeHex] : [])),
        variantId: own.length === 1 ? own[0]!.id : null,
        available: own.reduce((sum, v) => sum + (stock.get(v.id)?.available ?? 0), 0),
      };
    });
  }

  private variantsOf(productIds: string[], tx: Tx = this.db) {
    return productIds.length
      ? tx.select().from(variants).where(inArray(variants.productId, productIds)).orderBy(asc(variants.position))
      : Promise.resolve([]);
  }

  async facets() {
    const brands = await this.db.selectDistinct({ brand: products.brand }).from(products)
      .where(eq(products.active, true)).orderBy(asc(products.brand));
    return { categories: CATEGORIES, skinTypes: SKIN_TYPES, brands: brands.map((b) => b.brand) };
  }

  async bySlug(slug: string) {
    const [product] = await this.db.select().from(products).where(and(eq(products.slug, slug), eq(products.active, true)));
    if (!product) throw new NotFoundException('Product not found');
    const own = (await this.variantsOf([product.id])).filter((v) => v.active);
    const stock = await this.inventory.levels(own.map((v) => v.id));
    // Related: same category, products for the same skin types first.
    const related = await this.db.select().from(products)
      .where(and(eq(products.category, product.category), eq(products.active, true), ne(products.id, product.id)))
      .orderBy(desc(sql`cardinality(array(select unnest(${products.skinTypes}) intersect select unnest(array[${sql.join(
        product.skinTypes.length ? product.skinTypes.map((s) => sql`${s}`) : [sql`''`], sql`, `)}]::text[])))`))
      .limit(4);
    return {
      product,
      variants: own.map((v) => ({
        id: v.id, label: v.label, shadeHex: v.shadeHex, mrp: v.mrp, price: v.price,
        available: stock.get(v.id)?.available ?? 0,
      })),
      related: await this.cards(related),
    };
  }

  /** What other modules need to price and name a line. */
  async variantDetails(ids: string[], tx: Tx = this.db) {
    if (!ids.length) return new Map<string, VariantDetail>();
    const rows = await tx.select({
      variantId: variants.id, label: variants.label, price: variants.price, mrp: variants.mrp,
      name: products.name, brand: products.brand, slug: products.slug, image: sql<string | null>`${products.images}[1]`,
      sellable: sql<boolean>`${variants.active} and ${products.active}`,
    }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(inArray(variants.id, ids));
    return new Map(rows.map((r) => [r.variantId, r]));
  }

  // ---- owner ----

  async stockList(q?: string) {
    const like = `%${(q ?? '').replace(/[\\%_]/g, '\\$&')}%`;
    const rows = await this.db.select({
      variantId: variants.id, label: variants.label, barcode: variants.barcode, price: variants.price,
      name: products.name, brand: products.brand, productId: products.id,
    }).from(variants).innerJoin(products, eq(products.id, variants.productId))
      .where(and(eq(variants.active, true), q
        ? or(eq(variants.barcode, q), sql`(${products.name} || ' ' || ${products.brand}) ilike ${like}`)
        : undefined))
      .orderBy(asc(products.name), asc(variants.position)).limit(200);
    const stock = await this.inventory.levels(rows.map((r) => r.variantId));
    return rows.map((r) => ({ ...r, ...stock.get(r.variantId)! }));
  }

  async ownerList() {
    const rows = await this.db.select().from(products).orderBy(desc(products.createdAt));
    const cards = await this.cards(rows);
    return cards.map((c, i) => ({ ...c, active: rows[i]!.active }));
  }

  async ownerGet(id: string) {
    const [product] = await this.db.select().from(products).where(eq(products.id, id));
    if (!product) throw new NotFoundException('Product not found');
    return { ...product, variants: (await this.variantsOf([id])).filter((v) => v.active) };
  }

  async create(input: ProductInput) {
    const { variants: lines, ...fields } = input;
    const slug = `${`${fields.brand} ${fields.name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${randomBytes(2).toString('hex')}`;
    const id = await this.save(async (tx) => {
      const [product] = await tx.insert(products).values({ ...fields, slug }).returning();
      for (const [position, line] of lines.entries()) await this.addVariant(tx, product!.id, line, position);
      return product!.id;
    });
    return this.ownerGet(id);
  }

  private async save<T>(work: (tx: Tx) => Promise<T>) {
    try {
      return await this.db.transaction(work);
    } catch (error) {
      const cause = (error as { cause?: { code?: string; constraint?: string } }).cause;
      if (cause?.code === '23505' && cause.constraint?.includes('barcode')) {
        throw new ConflictException('Another item already uses one of those barcodes');
      }
      throw error;
    }
  }

  private async addVariant(tx: Tx, productId: string, line: ProductInput['variants'][number], position: number) {
    const { id: _ignored, openingStock, barcode, ...fields } = line;
    const [variant] = await tx.insert(variants)
      .values({ ...fields, barcode: barcode || null, productId, position }).returning();
    await this.inventory.create(tx, variant!.id, openingStock ?? 0);
  }

  async update(id: string, input: ProductInput) {
    const { variants: lines, ...fields } = input;
    await this.ownerGet(id);
    await this.save(async (tx) => {
      await tx.update(products).set(fields).where(eq(products.id, id));
      const existing = await this.variantsOf([id], tx);
      // Cleared first, so barcodes can be swapped or moved between variants.
      await tx.update(variants).set({ barcode: null }).where(eq(variants.productId, id));
      for (const [position, line] of lines.entries()) {
        if (line.id && existing.some((v) => v.id === line.id)) {
          const { id: variantId, openingStock: _stock, barcode, ...rest } = line;
          await tx.update(variants).set({ ...rest, barcode: barcode || null, position, active: true })
            .where(eq(variants.id, variantId!));
        } else await this.addVariant(tx, id, line, position);
      }
      // Sold variants stay for order history, so removal only hides them.
      for (const gone of existing.filter((v) => !lines.some((l) => l.id === v.id))) {
        await tx.update(variants).set({ active: false, barcode: null }).where(eq(variants.id, gone.id));
      }
    });
    return this.ownerGet(id);
  }
}

export type VariantDetail = {
  variantId: string; label: string; price: number; mrp: number; name: string; brand: string; slug: string;
  image: string | null; sellable: boolean;
};
