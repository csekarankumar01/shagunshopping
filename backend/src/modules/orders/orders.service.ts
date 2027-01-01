import {
  BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import type { Address, OrderStatus } from '@shagun/shared';
import { and, asc, desc, eq, inArray, isNull, lt, sql, or } from 'drizzle-orm';
import type { SessionUser } from '../../common/access.js';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import type { Database, Tx } from '../../database/database.js';
import { DATABASE } from '../../database/database.module.js';
import { orderItems, orders, users } from '../../database/schema/index.js';
import { CartService } from '../cart/cart.service.js';
import { InventoryService, OutOfStockError } from '../inventory/inventory.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from '../payments/payment-gateway.js';

export const HOLD_MINUTES = 10;
/** How long past expiry stock stays held while the gateway cannot say whether it was paid. */
const OUTAGE_GRACE_MINUTES = 30;
type Order = typeof orders.$inferSelect;
type NewOrder = { address: Address; paymentMethod: 'online' | 'cod'; idempotencyKey: string };

/** The statuses the owner may move an order to, from each status. */
const NEXT: Record<string, OrderStatus[]> = {
  placed: ['packed'], packed: ['shipped'], shipped: ['delivered', 'returned'],
};
const rupees = (paise: number) => `Rs ${(paise / 100).toLocaleString('en-IN')}`;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly cart: CartService,
    private readonly inventory: InventoryService,
    private readonly notifications: NotificationsService,
  ) {}

  private get db() {
    return this.database.db;
  }

  async create(user: SessionUser, input: NewOrder) {
    const id = await this.db.transaction(async (tx) => {
      // One checkout at a time per customer, so a double click finds the first order.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${user.id}))`);
      const [existing] = await tx.select({ id: orders.id }).from(orders)
        .where(and(eq(orders.userId, user.id), eq(orders.idempotencyKey, input.idempotencyKey)));
      if (existing) return existing.id;

      // A new checkout replaces an unfinished one, so its held stock is free again.
      const unfinished = await tx.select({ id: orders.id }).from(orders)
        .where(and(eq(orders.userId, user.id), eq(orders.status, 'pending_payment'))).for('update');
      const replaced = unfinished.length
        ? await tx.select({ variantId: orderItems.variantId }).from(orderItems)
          .where(inArray(orderItems.orderId, unfinished.map((o) => o.id)))
        : [];
      const lines = await this.cart.lines(user.id, tx);
      await this.inventory.lock(tx, [...lines, ...replaced].map((l) => l.variantId));
      for (const old of unfinished) {
        await this.inventory.release(tx, old.id);
        await tx.update(orders).set({ status: 'expired' }).where(eq(orders.id, old.id));
      }

      const view = await this.cart.view(lines, tx);
      if (!view.items.length) throw new BadRequestException('Your cart is empty');
      if (view.items.length !== lines.length) {
        throw new ConflictException('Something in your cart is no longer sold. Please check your cart.');
      }
      const cod = input.paymentMethod === 'cod';
      if (cod && !view.codAllowed) {
        throw new BadRequestException(`Cash on delivery is available up to ${rupees(this.config.codLimit)}`);
      }
      const [order] = await tx.insert(orders).values({
        userId: user.id, status: cod ? 'placed' : 'pending_payment', paymentMethod: input.paymentMethod,
        itemsTotal: view.itemsTotal,
        deliveryFee: cod ? view.codDeliveryFee : view.deliveryFee, total: cod ? view.codTotal : view.total,
        address: input.address, idempotencyKey: input.idempotencyKey,
        expiresAt: cod ? null : new Date(Date.now() + HOLD_MINUTES * 60_000),
      }).returning();
      await tx.insert(orderItems).values(view.items.map((i) => ({
        orderId: order!.id, variantId: i.variantId, name: i.name, label: i.label, price: i.price, qty: i.qty,
      })));
      try {
        if (cod) await this.inventory.take(tx, lines, 'Online sale', order!.id);
        else await this.inventory.hold(tx, order!.id, user.id, lines);
      } catch (error) {
        if (!(error instanceof OutOfStockError)) throw error;
        const item = view.items.find((i) => i.variantId === error.variantId)!;
        throw new ConflictException(`Not enough stock left for ${item.name} (${item.label})`);
      }
      if (cod) {
        await this.cart.remove(tx, user.id, lines.map((l) => l.variantId));
        await this.mail(tx, order!, 'is placed', `Please keep ${rupees(order!.total)} ready for delivery.`);
      }
      return order!.id;
    });
    await this.openPayment(id);
    const order = await this.get(user, id);
    return { order, payment: order.payment };
  }

  /** The gateway is called outside the transaction, so a slow network never holds database locks. */
  private async openPayment(id: string) {
    const [order] = await this.db.select().from(orders).where(eq(orders.id, id));
    if (!order || order.status !== 'pending_payment' || order.gatewayOrderId) return;
    try {
      const gatewayOrderId = await this.gateway.createOrder(order.total, order.id);
      // Only the first gateway order is kept, so a payment always matches what the page shows.
      await this.db.update(orders).set({ gatewayOrderId }).where(and(eq(orders.id, id), isNull(orders.gatewayOrderId)));
    } catch (error) {
      this.logger.warn(`Payment gateway unavailable: ${(error as Error).message}`);
      await this.fail(id);
      throw new ServiceUnavailableException('Online payment is unavailable right now. Cash on delivery still works.');
    }
  }

  private async mail(tx: Tx, order: Order, headline: string, detail = '') {
    const [user] = await tx.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, order.userId));
    await this.notifications.queue(tx, user!.email, `Your order #${order.number} ${headline}`,
      `Hello ${user!.name},\n\nYour order #${order.number} ${headline}. ${detail}\n\nShagunShopping`);
  }

  /** Every change to an order locks its row first, so payment, expiry and cancellation take turns. */
  private withOrder<T>(id: string, work: (tx: Tx, order: Order) => Promise<T>) {
    return this.db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for('update');
      if (!order) throw new NotFoundException('Order not found');
      return work(tx, order);
    });
  }

  private items(orderId: string, tx: Tx = this.db) {
    return tx.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.name));
  }

  /** Safe to call any number of times for one payment. */
  async markPaid(id: string, paymentId: string) {
    await this.withOrder(id, async (tx, order) => {
      if (order.paymentStatus !== 'unpaid' || order.paymentMethod !== 'online') return;
      const items = await this.items(id, tx);
      let outcome: 'placed' | 'refund' = 'refund';
      const waiting = order.status === 'pending_payment';
      if (waiting && (await this.inventory.commit(tx, id))) {
        outcome = 'placed';
      } else if (waiting || order.status === 'expired') {
        // Nothing is held any more: sell it only if every item is still free.
        try {
          await tx.transaction((inner) => this.inventory.take(inner, items, 'Online sale', id));
          outcome = 'placed';
        } catch (error) {
          if (!(error instanceof OutOfStockError)) throw error;
        }
      }
      if (outcome === 'placed') {
        await tx.update(orders).set({ status: 'placed', paymentStatus: 'paid', gatewayPaymentId: paymentId })
          .where(eq(orders.id, id));
        await this.cart.remove(tx, order.userId, items.map((i) => i.variantId));
        await this.mail(tx, order, 'is placed', `We have received ${rupees(order.total)}.`);
      } else {
        await tx.update(orders)
          .set({ paymentStatus: 'refund_pending', gatewayPaymentId: paymentId, ...(waiting ? { status: 'expired' } : {}) })
          .where(eq(orders.id, id));
        await this.mail(tx, order, 'could not be completed', `We are refunding ${rupees(order.total)}.`);
      }
    });
  }

  async fail(id: string) {
    await this.withOrder(id, async (tx, order) => {
      if (order.status !== 'pending_payment') return;
      await this.inventory.release(tx, id);
      await tx.update(orders).set({ status: 'expired' }).where(eq(orders.id, id));
    });
  }

  /** Whether any order still needs the background work. */
  async hasPending() {
    const [order] = await this.db.select({ id: orders.id }).from(orders)
      .where(or(eq(orders.status, 'pending_payment'), eq(orders.paymentStatus, 'refund_pending'))).limit(1);
    return !!order;
  }

  async expireDue() {
    const due = await this.db.select().from(orders)
      .where(and(eq(orders.status, 'pending_payment'), lt(orders.expiresAt, new Date())))
      // Shuffled, so orders the gateway keeps failing on cannot crowd out the rest.
      .orderBy(sql`random()`).limit(50);
    for (const order of due) {
      try {
        // The payment message may have been lost, so ask before letting the stock go.
        const paymentId = order.gatewayOrderId && (await this.gateway.findPayment(order.gatewayOrderId));
        if (paymentId) await this.markPaid(order.id, paymentId);
        else await this.fail(order.id);
      } catch (error) {
        this.logger.warn(`Could not expire order ${order.number}: ${(error as Error).message}`);
        // Stop keeping stock from other buyers. The order stays open, so a payment is still found later.
        if (order.expiresAt! < new Date(Date.now() - OUTAGE_GRACE_MINUTES * 60_000)) await this.releaseHeld(order.id);
      }
    }
  }

  private releaseHeld(id: string) {
    return this.withOrder(id, async (tx, order) => {
      if (order.status === 'pending_payment') await this.inventory.release(tx, id);
    });
  }

  async sendRefunds() {
    // Fewest failures first, so a stuck refund never blocks the others.
    const due = await this.db.select({ id: orders.id }).from(orders).where(eq(orders.paymentStatus, 'refund_pending'))
      .orderBy(asc(orders.refundAttempts), asc(orders.createdAt)).limit(20);
    for (const { id } of due) {
      try {
        await this.withOrder(id, async (tx, order) => {
          if (order.paymentStatus !== 'refund_pending') return;
          await this.gateway.refund(order.gatewayPaymentId!, order.total);
          await tx.update(orders).set({ paymentStatus: 'refunded' }).where(eq(orders.id, id));
          await this.mail(tx, order, 'has been refunded', `${rupees(order.total)} is on its way back to you.`);
        });
      } catch (error) {
        this.logger.warn(`Refund failed, will retry: ${(error as Error).message}`);
        await this.db.update(orders).set({ refundAttempts: sql`${orders.refundAttempts} + 1` }).where(eq(orders.id, id));
      }
    }
  }

  /** The gateway reference of the customer's own order, whatever its status: money can arrive late. */
  async gatewayOrderFor(user: SessionUser, id: string) {
    await this.get(user, id);
    const [order] = await this.db.select({ ref: orders.gatewayOrderId }).from(orders).where(eq(orders.id, id));
    return order?.ref ?? null;
  }

  /** `customerId` limits the action to that customer's own order; the owner passes null. */
  async cancel(id: string, customerId: string | null) {
    await this.withOrder(id, async (tx, order) => {
      if (customerId && order.userId !== customerId) throw new NotFoundException('Order not found');
      if (!['pending_payment', 'placed', 'packed'].includes(order.status)) {
        throw new ConflictException('This order can no longer be cancelled');
      }
      if (order.status === 'pending_payment') await this.inventory.release(tx, id);
      else await this.inventory.putBack(tx, await this.items(id, tx), 'Order cancelled', id);
      const refund = order.paymentStatus === 'paid';
      await tx.update(orders).set({ status: 'cancelled', ...(refund ? { paymentStatus: 'refund_pending' as const } : {}) })
        .where(eq(orders.id, id));
      await this.mail(tx, order, 'is cancelled', refund ? 'Your refund has been started.' : '');
    });
  }

  async advance(id: string, status: OrderStatus, trackingUrl?: string) {
    if (status === 'cancelled') return this.cancel(id, null);
    await this.withOrder(id, async (tx, order) => {
      if (!NEXT[order.status]?.includes(status)) {
        throw new ConflictException(`An order that is ${order.status.replace('_', ' ')} cannot become ${status}`);
      }
      const change: Partial<Order> = { status, ...(trackingUrl ? { trackingUrl } : {}) };
      if (status === 'delivered' && order.paymentMethod === 'cod') change.paymentStatus = 'paid';
      if (status === 'returned') {
        await this.inventory.putBack(tx, await this.items(id, tx), 'Parcel returned', id);
        if (order.paymentStatus === 'paid') change.paymentStatus = 'refund_pending';
      }
      await tx.update(orders).set(change).where(eq(orders.id, id));
      await this.mail(tx, order, `is ${status}`, trackingUrl ? `Track it here: ${trackingUrl}` : '');
    });
  }

  private present(order: Order, items: (typeof orderItems.$inferSelect)[]) {
    const { idempotencyKey: _k, gatewayPaymentId: _p, gatewayOrderId, userId: _u, ...rest } = order;
    const payment = order.status === 'pending_payment' && gatewayOrderId
      ? { provider: this.gateway.name, keyId: this.gateway.keyId, gatewayOrderId, amount: order.total }
      : null;
    return { ...rest, items, payment };
  }

  async get(user: SessionUser, id: string) {
    const [order] = await this.db.select().from(orders).where(eq(orders.id, id));
    if (!order || (order.userId !== user.id && user.role !== 'owner')) throw new NotFoundException('Order not found');
    return this.present(order, await this.items(id));
  }

  private async withItems(rows: Order[]) {
    const items = rows.length
      ? await this.db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((o) => o.id)))
      : [];
    return rows.map((o) => this.present(o, items.filter((i) => i.orderId === o.id)));
  }

  async mine(userId: string) {
    return this.withItems(await this.db.select().from(orders).where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt)).limit(100));
  }

  async all(status?: string) {
    return this.withItems(await this.db.select().from(orders)
      .where(status ? eq(orders.status, status) : undefined).orderBy(desc(orders.createdAt)).limit(100));
  }

  async reorder(user: SessionUser, id: string) {
    const order = await this.get(user, id);
    return this.cart.merge(user.id, order.items.map((i) => ({ variantId: i.variantId, qty: i.qty })));
  }

  async orderIdFor(gatewayOrderId: string) {
    const [order] = await this.db.select({ id: orders.id }).from(orders).where(eq(orders.gatewayOrderId, gatewayOrderId));
    return order?.id;
  }
}
