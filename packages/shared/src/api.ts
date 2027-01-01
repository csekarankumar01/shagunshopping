import { z } from 'zod';

export const CATEGORIES = ['Skincare', 'Haircare', 'Makeup', 'Body Care', 'Fragrance', 'Wellness'] as const;
export const SKIN_TYPES = ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'] as const;
export const ORDER_STATUSES = [
  'pending_payment', 'placed', 'packed', 'shipped', 'delivered', 'cancelled', 'expired', 'returned',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type PaymentStatus = 'unpaid' | 'paid' | 'refund_pending' | 'refunded';

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));
const password = z.string().min(8, 'Use at least 8 characters').max(100);
const text = (label: string, max = 120) => z.string().trim().min(1, `${label} is required`).max(max);

export const registerSchema = z.object({ name: text('Name', 60), email, password });
export const loginSchema = z.object({ email, password: z.string().min(1).max(100) });
const code = z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code');
/** The password is asked again, so a code can only activate the account its reader signed up for. */
export const verifySchema = z.object({ email, code, password: z.string().min(1).max(100) });
export const emailSchema = z.object({ email });
export const resetSchema = z.object({ email, code, password });

export const addressSchema = z.object({
  fullName: text('Full name', 60),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number'),
  line1: text('Address'),
  line2: z.string().trim().max(120).optional(),
  city: text('City', 60),
  state: text('State', 60),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
});
export type Address = z.infer<typeof addressSchema>;

const qty = z.number().int().min(1).max(10);
export const cartLineSchema = z.object({ variantId: z.uuid(), qty });
export const cartSetSchema = z.object({ variantId: z.uuid(), qty: z.number().int().min(0).max(10) });
export const cartMergeSchema = z.object({ items: z.array(cartLineSchema).max(50) });

export const orderSchema = z.object({
  address: addressSchema,
  paymentMethod: z.enum(['online', 'cod']),
  idempotencyKey: z.string().min(8).max(64),
});

export const variantInputSchema = z
  .object({
    id: z.uuid().optional(),
    label: text('Label', 40),
    shadeHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullish(),
    barcode: z.string().trim().max(40).nullish(),
    mrp: z.number().int().positive().max(10_000_000), // paise: one lakh rupees
    price: z.number().int().positive(),
    openingStock: z.number().int().min(0).max(100000).optional(),
  })
  .refine((v) => v.price <= v.mrp, { message: 'Price cannot be above MRP', path: ['price'] });

export const productInputSchema = z.object({
  name: text('Name', 140),
  brand: text('Brand', 60),
  category: z.enum(CATEGORIES),
  description: z.string().trim().max(4000).default(''),
  size: z.string().trim().max(40).default(''),
  ingredients: z.string().trim().max(2000).default(''),
  howToUse: z.string().trim().max(2000).default(''),
  featured: z.boolean().default(false),
  skinTypes: z.array(z.enum(SKIN_TYPES)).default([]),
  // Links to photos (Cloudinary, the brand's CDN) or files uploaded to this shop.
  images: z.array(z.string().trim().max(600).regex(/^(https:\/\/|\/(?!\/))/, 'Photo links must start with https://')).max(8).default([]),
  active: z.boolean().default(true),
  variants: z.array(variantInputSchema).min(1).max(20),
});
export type ProductInput = z.infer<typeof productInputSchema>;

export const stockAdjustSchema = z.object({
  variantId: z.uuid(),
  delta: z.number().int().min(-100000).max(100000),
  note: z.string().trim().max(120).default('Adjustment'),
});

export const counterSaleSchema = z.object({
  items: z.array(z.object({ variantId: z.uuid(), qty: z.number().int().min(1).max(100) })).min(1).max(50),
  paymentMode: z.enum(['cash', 'upi', 'card']),
  idempotencyKey: z.string().min(8).max(64),
});

export const statusChangeSchema = z.object({
  status: z.enum(['packed', 'shipped', 'delivered', 'returned', 'cancelled']),
  trackingUrl: z.url({ protocol: /^https?$/ }).optional(),
});
