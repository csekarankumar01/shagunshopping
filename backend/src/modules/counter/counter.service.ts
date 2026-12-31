import { BadRequestException, ConflictException, Inject, Injectable } from '@nestjs/common';
import { desc, eq, inArray, sql } from 'drizzle-orm';
import type { Database } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';
import { counterSaleItems, counterSales } from '../../database/schema/index.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { InventoryService, OutOfStockError, type Line } from '../inventory/inventory.service.js';

type Sale = { items: Line[]; paymentMode: 'cash' | 'upi' | 'card'; idempotencyKey: string };

@Injectable()
export class CounterService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
  ) {}

  async sell({ items, paymentMode, idempotencyKey }: Sale) {
    return this.database.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${idempotencyKey}))`);
      const [existing] = await tx.select().from(counterSales).where(eq(counterSales.idempotencyKey, idempotencyKey));
      if (existing) return existing;

      // The same item scanned twice is one line.
      const quantities = new Map<string, number>();
      for (const l of items) quantities.set(l.variantId, (quantities.get(l.variantId) ?? 0) + l.qty);
      const lines = [...quantities].map(([variantId, qty]) => ({ variantId, qty }));

      const details = await this.catalog.variantDetails(lines.map((l) => l.variantId), tx);
      const rows = lines.map((l) => {
        const d = details.get(l.variantId);
        if (!d) throw new BadRequestException('Unknown item');
        return { variantId: l.variantId, qty: l.qty, name: d.name, label: d.label, price: d.price };
      });
      const total = rows.reduce((sum, r) => sum + r.price * r.qty, 0);
      const [sale] = await tx.insert(counterSales).values({ total, paymentMode, idempotencyKey }).returning();
      try {
        await this.inventory.take(tx, lines, 'Counter sale', sale!.id);
      } catch (error) {
        if (!(error instanceof OutOfStockError)) throw error;
        const d = details.get(error.variantId)!;
        throw new ConflictException(`Not enough free stock of ${d.name} (${d.label}). Some may be held for online orders.`);
      }
      await tx.insert(counterSaleItems).values(rows.map((r) => ({ ...r, saleId: sale!.id })));
      return sale!;
    });
  }

  async recent() {
    const sales = await this.database.db.select().from(counterSales).orderBy(desc(counterSales.createdAt)).limit(30);
    const items = sales.length
      ? await this.database.db.select().from(counterSaleItems).where(inArray(counterSaleItems.saleId, sales.map((s) => s.id)))
      : [];
    return sales.map((s) => ({ ...s, items: items.filter((i) => i.saleId === s.id) }));
  }
}
