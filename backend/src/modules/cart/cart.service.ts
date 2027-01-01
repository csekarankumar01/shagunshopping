import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import type { Database, Tx } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';
import { cartItems } from '../../database/schema/index.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { InventoryService, type Line } from '../inventory/inventory.service.js';
import { deliveryFee } from './pricing.js';

@Injectable()
export class CartService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
  ) {}

  lines(userId: string, tx: Tx = this.database.db): Promise<Line[]> {
    return tx.select({ variantId: cartItems.variantId, qty: cartItems.qty }).from(cartItems)
      .where(eq(cartItems.userId, userId)).orderBy(asc(cartItems.createdAt));
  }

  /** Prices lines from the database. Also used for visitors, whose cart lives in the browser. */
  async view(lines: Line[], tx: Tx = this.database.db, userId?: string) {
    const ids = lines.map((l) => l.variantId);
    const details = await this.catalog.variantDetails(ids, tx);
    const stock = await this.inventory.levels(ids, tx, userId);
    const items = lines.flatMap((line) => {
      const detail = details.get(line.variantId);
      if (!detail?.sellable) return [];
      const { sellable: _, ...rest } = detail;
      return [{ ...rest, qty: line.qty, available: stock.get(line.variantId)?.available ?? 0 }];
    });
    const itemsTotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const fee = deliveryFee(itemsTotal, 'online', this.config);
    const codFee = deliveryFee(itemsTotal, 'cod', this.config);
    return {
      items, itemsTotal, deliveryFee: fee, total: itemsTotal + fee,
      codDeliveryFee: codFee, codTotal: itemsTotal + codFee, codAllowed: itemsTotal <= this.config.codLimit,
      freeDelivery: { online: this.config.freeDeliveryAbove, cod: this.config.freeDeliveryAboveCod },
    };
  }

  async get(userId: string) {
    const lines = await this.lines(userId);
    const view = await this.view(lines, this.database.db, userId);
    // Items the shop no longer sells are removed, or they would block checkout unseen.
    const shown = new Set(view.items.map((i) => i.variantId));
    await this.remove(this.database.db, userId, lines.map((l) => l.variantId).filter((id) => !shown.has(id)));
    return view;
  }

  async set(userId: string, variantId: string, qty: number) {
    if (qty === 0) {
      await this.remove(this.database.db, userId, [variantId]);
    } else {
      const detail = (await this.catalog.variantDetails([variantId])).get(variantId);
      if (!detail?.sellable) throw new BadRequestException('That item is no longer sold');
      await this.database.db.insert(cartItems).values({ userId, variantId, qty })
        .onConflictDoUpdate({ target: [cartItems.userId, cartItems.variantId], set: { qty } });
    }
    return this.get(userId);
  }

  /** Adds a visitor's cart to the saved one. The larger quantity wins, so signing in twice never doubles it. */
  async merge(userId: string, incoming: Line[]) {
    const saved = new Map((await this.lines(userId)).map((l) => [l.variantId, l.qty]));
    const details = await this.catalog.variantDetails(incoming.map((l) => l.variantId));
    for (const line of incoming) {
      if (!details.get(line.variantId)?.sellable) continue;
      const qty = Math.max(line.qty, saved.get(line.variantId) ?? 0);
      await this.set(userId, line.variantId, qty);
    }
    return this.get(userId);
  }

  async remove(tx: Tx, userId: string, variantIds: string[]) {
    if (!variantIds.length) return;
    await tx.delete(cartItems).where(and(eq(cartItems.userId, userId), inArray(cartItems.variantId, variantIds)));
  }
}
