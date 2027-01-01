import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { Database, Tx } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';
import { stockHolds, stockLevels, stockMovements } from '../../database/schema/index.js';

export type Line = { variantId: string; qty: number };

export class OutOfStockError extends ConflictException {
  constructor(readonly variantId: string) {
    super('Not enough stock for one of the items');
  }
}

/** The only code that changes stock. Every method runs inside the caller's transaction. */
@Injectable()
export class InventoryService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  // A fixed order means two orders for the same items can never wait on each other.
  private sorted<T extends Line>(lines: T[]) {
    return [...lines].sort((a, b) => a.variantId.localeCompare(b.variantId));
  }

  /**
   * Locks stock rows in the same fixed order. Call it first when one transaction both frees and claims stock,
   * or two such transactions can each wait for a row the other has.
   */
  async lock(tx: Tx, variantIds: string[]) {
    if (!variantIds.length) return;
    await tx.select({ id: stockLevels.variantId }).from(stockLevels).where(inArray(stockLevels.variantId, variantIds))
      .orderBy(asc(stockLevels.variantId)).for('no key update');
  }

  private async record(tx: Tx, variantId: string, change: number, reason: string, reference?: string) {
    await tx.insert(stockMovements).values({ variantId, change, reason, reference });
  }

  async create(tx: Tx, variantId: string, opening: number) {
    await tx.insert(stockLevels).values({ variantId, onHand: opening });
    if (opening) await this.record(tx, variantId, opening, 'Opening stock');
  }

  /** The guard and the change are one statement, so two buyers cannot both get the last unit. */
  private async claim(tx: Tx, line: Line, column: 'onHand' | 'held') {
    const change = column === 'onHand'
      ? { onHand: sql`${stockLevels.onHand} - ${line.qty}` }
      : { held: sql`${stockLevels.held} + ${line.qty}` };
    const done = await tx.update(stockLevels).set(change)
      .where(and(eq(stockLevels.variantId, line.variantId), sql`${stockLevels.onHand} - ${stockLevels.held} >= ${line.qty}`))
      .returning();
    if (!done.length) throw new OutOfStockError(line.variantId);
  }

  async take(tx: Tx, lines: Line[], reason: string, reference: string) {
    for (const line of this.sorted(lines)) {
      await this.claim(tx, line, 'onHand');
      await this.record(tx, line.variantId, -line.qty, reason, reference);
    }
  }

  async hold(tx: Tx, orderId: string, holderId: string, lines: Line[]) {
    for (const line of this.sorted(lines)) {
      await this.claim(tx, line, 'held');
      await tx.insert(stockHolds).values({ orderId, holderId, variantId: line.variantId, qty: line.qty });
    }
  }

  /** A hold leaves 'held' once, so payment and expiry cannot both use it. */
  private async settle(tx: Tx, orderId: string, status: 'sold' | 'released') {
    const holds = await tx.update(stockHolds).set({ status })
      .where(and(eq(stockHolds.orderId, orderId), eq(stockHolds.status, 'held'))).returning();
    for (const hold of this.sorted(holds)) {
      await tx.update(stockLevels).set({
        held: sql`${stockLevels.held} - ${hold.qty}`,
        ...(status === 'sold' ? { onHand: sql`${stockLevels.onHand} - ${hold.qty}` } : {}),
      }).where(eq(stockLevels.variantId, hold.variantId));
      if (status === 'sold') await this.record(tx, hold.variantId, -hold.qty, 'Online sale', orderId);
    }
    return holds.length;
  }

  /** Sells what the order holds. Returns how many holds there were: none means they were freed earlier. */
  commit(tx: Tx, orderId: string) {
    return this.settle(tx, orderId, 'sold');
  }

  release(tx: Tx, orderId: string) {
    return this.settle(tx, orderId, 'released');
  }

  async putBack(tx: Tx, lines: Line[], reason: string, reference: string) {
    for (const line of this.sorted(lines)) {
      await tx.update(stockLevels).set({ onHand: sql`${stockLevels.onHand} + ${line.qty}` })
        .where(eq(stockLevels.variantId, line.variantId));
      await this.record(tx, line.variantId, line.qty, reason, reference);
    }
  }

  async adjust(variantId: string, delta: number, note: string) {
    await this.database.db.transaction(async (tx) => {
      const done = await tx.update(stockLevels).set({ onHand: sql`${stockLevels.onHand} + ${delta}` })
        .where(and(eq(stockLevels.variantId, variantId), sql`${stockLevels.onHand} + ${delta} >= ${stockLevels.held}`))
        .returning();
      if (!done.length) throw new ConflictException('Stock cannot go below what is held for online orders');
      await this.record(tx, variantId, delta, note);
    });
  }

  /** `holderId`'s own holds count as available to them: a new checkout replaces the earlier one. */
  async levels(variantIds: string[], tx: Tx = this.database.db, holderId?: string) {
    const rows = variantIds.length
      ? await tx.select().from(stockLevels).where(inArray(stockLevels.variantId, variantIds))
      : [];
    const own = holderId
      ? await tx.select().from(stockHolds).where(and(eq(stockHolds.holderId, holderId), eq(stockHolds.status, 'held')))
      : [];
    const mine = (id: string) => own.reduce((sum, h) => (h.variantId === id ? sum + h.qty : sum), 0);
    return new Map(rows.map((r) => [
      r.variantId, { onHand: r.onHand, held: r.held, available: r.onHand - r.held + mine(r.variantId) },
    ]));
  }
}
