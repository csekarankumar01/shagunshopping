import type { Slide } from '../../components/slideshow';

const photo = (id: string, width: number) => `https://images.unsplash.com/${id}?w=${width}&auto=format&fit=crop&q=80`;

/** One mood photo per category; categories without one use the shop front. */
export const photos: Record<string, string> = {
  Skincare: photo('photo-1570172619644-dfd03ed5d881', 1600),
  Haircare: photo('photo-1522337360788-8b13dee7a37e', 1600),
  'Body Care': photo('photo-1540555700478-4be289fbecef', 1600),
};
export const STOREFRONT = '/shagun_storefront.jpg';

export const banners: Slide[] = [
  { image: STOREFRONT, eyebrow: "Meerut's beauty counter since 2000", title: 'Unleash your boldest self', href: '/shop?featured=true', action: 'Shop trending' },
  { image: photos['Body Care']!, eyebrow: 'Body care', title: 'Soft skin, every day', href: '/shop?category=Body%20Care', action: 'Shop body care' },
];

export const guides = [
  {
    topic: 'Skincare', author: 'Shagun Editorial Team', minutes: 4, image: photo('photo-1570172619644-dfd03ed5d881', 800),
    title: 'The 5-Step Morning Skincare Ritual for Indian Weather',
    summary: 'How to protect against humidity and UV damage while maintaining natural hydration all day.',
    body: [
      'Indian weather presents unique challenges for skincare: intense UV indices, tropical humidity, and urban pollution. Follow this 5-step morning protocol recommended by our in-house dermatologists:',
      '1. Gentle Sulphate-Free Cleanser: Wash away overnight sebum without stripping natural ceramides.',
      '2. Hydrating Rose & Botanical Mist: Replenish essential moisture and prep skin for serums.',
      '3. 10% Vitamin C + Ferulic Acid Serum: Shields against oxidation, pollution, and brightens pigmentation.',
      '4. Oil-Free Gel Moisturiser: Lock in hydration with hyaluronic acid and cica without feeling sticky.',
      '5. Broad-Spectrum SPF 50+ PA++++: Non-negotiable sun protection that prevents tanning and premature ageing.',
    ],
  },
  {
    topic: 'Haircare', author: 'Dr. Ananya Sharma, Ayurvedic Expert', minutes: 5, image: photo('photo-1527799820374-dcf8d9d4a388', 800),
    title: 'Ayurvedic Hair Oiling: The Ancient Secret for Strong Roots',
    summary: 'Why weekly scalp massage with cold-pressed rosemary and bhringraj stimulates thicker, glossier hair.',
    body: [
      'Known as Shiro Abhyanga, traditional hair oiling is much more than deep conditioning—it is a therapy that relaxes the nervous system and promotes cellular nourishment to hair follicles.',
      'Key Botanicals:',
      '• Bhringraj: Revered in Ayurveda as the king of hair for arresting premature greying and hair thinning.',
      '• Cold-Pressed Rosemary Oil: Clinically shown to rival minoxidil for stimulating micro-circulation and root density.',
      '• Sweet Almond & Amla: Packed with natural Vitamin E and tannins that smooth frizz and seal hair cuticles.',
      'Ritual: Warm 2-3 tablespoons of oil. Massage scalp with circular fingertips for 10 minutes. Leave on for 45 minutes before rinsing with a sulphate-free cleanser.',
    ],
  },
  {
    topic: 'Wellness', author: 'Kavita Mehta, Beauty Editor', minutes: 3, image: photo('photo-1540555700478-4be289fbecef', 800),
    title: 'The Festive Glow Guide: Pre-Party Skin Prep in 30 Minutes',
    summary: 'Quick exfoliation and Kumkumadi facial oil pressing techniques to unlock all-night radiant skin.',
    body: [
      'When you have 30 minutes before a wedding or festive celebration, follow this express skin awakening ritual:',
      '1. 5-Minute Mild Enzyme Polish: Buff away dead skin cells to create an ultra-smooth canvas for makeup.',
      '2. Ice Roller Awakening: Glide chilled stainless steel over cheekbones and jawline to drain fluid and reduce puffiness.',
      '3. Kumkumadi Glow Drops: Press 3 drops of pure saffron oil onto high points of cheekbones.',
      '4. Hyaluronic Plump Cream: Lock in dewy glass-skin bounce that stays luminous all night long.',
    ],
  },
];
