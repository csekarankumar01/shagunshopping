/** The shop's own details, as shown on shagunshopping.com. */
export const SHOP_NAME = 'Shagun Shopping';
export const SHOP_YEARS = new Date().getFullYear() - 2000;
export const ADDRESS = '1, Saraswati Vihar, Rohta Road, Meerut — 250001';
export const PHONES = ['+91 99270 28982', '+91 87912 10021'];
export const WHATSAPP = 'https://wa.me/919927028982';
export const EMAIL = 'shagunshopping.meerut@gmail.com';
export const BRANDS = [
  'Lotus Herbals', 'FixDERMA', 'Pilgrim', 'Mitvana', 'Dot & Key', 'Moxie', 'Mitchell', 'Nivok', 'Swiss Beauty',
  'Insight', 'Deconstruct', 'Dr. Su', 'Ras Luxury', 'Oriflame', 'Komeo Wellness', 'Jovees', 'Aysun Herbal', 'Sanfe',
];
/** Delivery rules as written on the pages. The server works out the real fee (backend: modules/cart/pricing.ts). */
export const FREE_DELIVERY = { online: '₹1,199', cod: '₹1,499' };
export const DELIVERY_FEE = '₹49';
export const COD_LIMIT = '₹2,500';
