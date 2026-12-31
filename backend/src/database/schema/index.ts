// Code-first schema. Each section belongs to one module, which alone changes those tables.
import { sql } from 'drizzle-orm';
import {
  boolean, check, index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, unique, uuid,
} from 'drizzle-orm/pg-core';

const id = () => uuid('id').primaryKey().defaultRandom();
const at = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => at('created_at').notNull().defaultNow();

// ---- identity ----
export const users = pgTable('users', {
  id: id(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['customer', 'owner'] }).notNull().default('customer'),
  verifiedAt: at('verified_at'),
  codeHash: text('code_hash'),
  codeExpiresAt: at('code_expires_at'),
  codeAttempts: integer('code_attempts').notNull().default(0),
  createdAt: createdAt(),
});

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: at('expires_at').notNull(),
});

export const addresses = pgTable('addresses', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  line1: text('line1').notNull(),
  line2: text('line2'),
  city: text('city').notNull(),
  state: text('state').notNull(),
  pincode: text('pincode').notNull(),
  createdAt: createdAt(),
}, (t) => [index('addresses_user_idx').on(t.userId)]);

// ---- catalog ----
export const products = pgTable('products', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  brand: text('brand').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull().default(''),
  skinTypes: text('skin_types').array().notNull().default(sql`'{}'::text[]`),
  images: text('images').array().notNull().default(sql`'{}'::text[]`),
  size: text('size').notNull().default(''),
  ingredients: text('ingredients').notNull().default(''),
  howToUse: text('how_to_use').notNull().default(''),
  featured: boolean('featured').notNull().default(false),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [index('products_category_idx').on(t.category)]);

export const variants = pgTable('variants', {
  id: id(),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  shadeHex: text('shade_hex'),
  barcode: text('barcode').unique(),
  mrp: integer('mrp').notNull(),
  price: integer('price').notNull(),
  active: boolean('active').notNull().default(true),
  position: integer('position').notNull().default(0),
}, (t) => [index('variants_product_idx').on(t.productId), check('variants_price_check', sql`${t.price} > 0 and ${t.price} <= ${t.mrp}`)]);

// ---- inventory ----
export const stockLevels = pgTable('stock_levels', {
  variantId: uuid('variant_id').primaryKey().references(() => variants.id, { onDelete: 'cascade' }),
  onHand: integer('on_hand').notNull().default(0),
  held: integer('held').notNull().default(0),
}, (t) => [check('stock_levels_check', sql`${t.held} >= 0 and ${t.held} <= ${t.onHand}`)]);

export const stockHolds = pgTable('stock_holds', {
  id: id(),
  orderId: uuid('order_id').notNull(),
  holderId: uuid('holder_id').notNull(),
  variantId: uuid('variant_id').notNull().references(() => variants.id),
  qty: integer('qty').notNull(),
  status: text('status', { enum: ['held', 'sold', 'released'] }).notNull().default('held'),
  createdAt: createdAt(),
}, (t) => [index('stock_holds_order_idx').on(t.orderId)]);

export const stockMovements = pgTable('stock_movements', {
  id: serial('id').primaryKey(),
  variantId: uuid('variant_id').notNull().references(() => variants.id, { onDelete: 'cascade' }),
  change: integer('change').notNull(),
  reason: text('reason').notNull(),
  reference: text('reference'),
  createdAt: createdAt(),
}, (t) => [index('stock_movements_variant_idx').on(t.variantId)]);

// ---- cart ----
export const cartItems = pgTable('cart_items', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').notNull().references(() => variants.id, { onDelete: 'cascade' }),
  qty: integer('qty').notNull(),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.variantId] })]);

// ---- orders ----
export const orders = pgTable('orders', {
  id: id(),
  number: serial('number').notNull(),
  userId: uuid('user_id').notNull().references(() => users.id),
  status: text('status').notNull(),
  paymentMethod: text('payment_method', { enum: ['online', 'cod'] }).notNull(),
  paymentStatus: text('payment_status', { enum: ['unpaid', 'paid', 'refund_pending', 'refunded'] }).notNull().default('unpaid'),
  itemsTotal: integer('items_total').notNull(),
  deliveryFee: integer('delivery_fee').notNull(),
  total: integer('total').notNull(),
  address: jsonb('address').notNull(),
  idempotencyKey: text('idempotency_key').notNull(),
  gatewayOrderId: text('gateway_order_id').unique(),
  gatewayPaymentId: text('gateway_payment_id'),
  trackingUrl: text('tracking_url'),
  refundAttempts: integer('refund_attempts').notNull().default(0),
  expiresAt: at('expires_at'),
  createdAt: createdAt(),
}, (t) => [unique('orders_idempotency').on(t.userId, t.idempotencyKey), index('orders_status_idx').on(t.status)]);

export const orderItems = pgTable('order_items', {
  id: id(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').notNull().references(() => variants.id),
  name: text('name').notNull(),
  label: text('label').notNull(),
  price: integer('price').notNull(),
  qty: integer('qty').notNull(),
}, (t) => [index('order_items_order_idx').on(t.orderId)]);

// ---- counter ----
export const counterSales = pgTable('counter_sales', {
  id: id(),
  number: serial('number').notNull(),
  total: integer('total').notNull(),
  paymentMode: text('payment_mode', { enum: ['cash', 'upi', 'card'] }).notNull(),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  createdAt: createdAt(),
});

export const counterSaleItems = pgTable('counter_sale_items', {
  id: id(),
  saleId: uuid('sale_id').notNull().references(() => counterSales.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').notNull().references(() => variants.id),
  name: text('name').notNull(),
  label: text('label').notNull(),
  price: integer('price').notNull(),
  qty: integer('qty').notNull(),
});

// ---- notifications ----
export const outbox = pgTable('outbox', {
  id: serial('id').primaryKey(),
  recipient: text('recipient').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  attempts: integer('attempts').notNull().default(0),
  sentAt: at('sent_at'),
  createdAt: createdAt(),
});
