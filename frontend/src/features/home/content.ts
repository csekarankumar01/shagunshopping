import type { Slide } from '../../components/slideshow';

const photo = (id: string) => `https://images.unsplash.com/${id}?w=1600&auto=format&fit=crop&q=80`;

/** One photo per category (our own shelves where we have them); categories without one use the shop front. */
export const photos: Record<string, string> = {
  Skincare: '/shelf_skincare.jpg',
  Haircare: '/shelf_haircare.jpg',
  'Body Care': photo('photo-1540555700478-4be289fbecef'),
};
export const STOREFRONT = '/shagun_storefront.jpg';

export const banners: Slide[] = [
  { image: STOREFRONT, eyebrow: "Meerut's beauty counter since 2000", title: 'Unleash your boldest self', href: '/shop?featured=true', action: 'Shop trending' },
];
