import type { Address, OrderStatus, PaymentStatus } from '@shagun/shared';

export type User = { id: string; email: string; name: string; role: 'customer' | 'owner' };
export type Card = {
  id: string; slug: string; name: string; brand: string; category: string; image: string | null; hoverImage: string | null;
  size: string; price: number; mrp: number; shades: string[]; variantId: string | null; available: number; active?: boolean;
};
export type Variant = { id: string; label: string; shadeHex: string | null; mrp: number; price: number; available: number };
export type ProductPage = {
  product: {
    id: string; name: string; brand: string; category: string; description: string; images: string[];
    size: string; ingredients: string; howToUse: string;
  };
  variants: Variant[];
  related: Card[];
};
export type CartView = {
  items: { variantId: string; qty: number; name: string; brand: string; label: string; slug: string; image: string | null; price: number; mrp: number; available: number }[];
  itemsTotal: number; deliveryFee: number; total: number; codDeliveryFee: number; codTotal: number; codAllowed: boolean;
  /** Item totals, in paise, from which delivery is free. */
  freeDelivery: { online: number; cod: number };
};
export type Order = {
  id: string; number: number; status: OrderStatus; paymentMethod: 'online' | 'cod'; paymentStatus: PaymentStatus;
  itemsTotal: number; deliveryFee: number; total: number; address: Address; trackingUrl: string | null;
  createdAt: string; expiresAt: string | null;
  items: { id: string; variantId: string; name: string; label: string; price: number; qty: number }[];
  payment: { provider: 'test' | 'razorpay'; keyId: string | null; gatewayOrderId: string; amount: number } | null;
};
export type Facets = { categories: string[]; brands: string[] };
