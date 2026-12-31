// Demo data: an owner account and invented products with generated artwork. Never for production.
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { ProductInput } from '@shagun/shared';
import { AppModule } from '../app.module.js';
import { loadEnvFile } from '../config/load-env-file.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { createOwner } from '../modules/identity/create-owner.js';
import type { Database } from './database.js';
import { DATABASE } from './database.module.js';

loadEnvFile();
if (process.env.NODE_ENV === 'production') throw new Error('Demo data must not be loaded in production');

const artFolder = fileURLToPath(new URL('../../../frontend/public/products/', import.meta.url));

type Shape = 'tube' | 'bottle' | 'jar' | 'lipstick' | 'dropper';
function art(shape: Shape, colour: string, brand: string) {
  const body: Record<Shape, string> = {
    tube: `<path d="M140 90h120l-14 220h-92z" fill="${colour}"/><rect x="158" y="310" width="84" height="34" rx="4" fill="#17211F"/>`,
    bottle: `<rect x="180" y="56" width="40" height="44" fill="#17211F"/><rect x="132" y="96" width="136" height="248" rx="34" fill="${colour}"/>`,
    jar: `<rect x="112" y="166" width="176" height="42" rx="8" fill="#17211F"/><rect x="100" y="204" width="200" height="140" rx="30" fill="${colour}"/>`,
    lipstick: `<path d="M172 70l56 30v70h-56z" fill="${colour}"/><rect x="164" y="168" width="72" height="56" fill="#C9A227"/><rect x="154" y="222" width="92" height="122" rx="6" fill="#17211F"/>`,
    dropper: `<rect x="176" y="50" width="48" height="50" rx="22" fill="#17211F"/><rect x="166" y="98" width="68" height="34" fill="#C9A227"/><rect x="140" y="130" width="120" height="214" rx="24" fill="${colour}"/>`,
  };
  const label = shape === 'lipstick' ? '' :
    `<rect x="150" y="236" width="100" height="52" fill="#fff" opacity=".92"/><text x="200" y="267" font-family="sans-serif" font-size="15" font-weight="700" text-anchor="middle" fill="#17211F">${brand.replace('&', '&amp;')}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${body[shape]}${label}<ellipse cx="200" cy="348" rx="120" ry="6" fill="#17211F" opacity=".12"/></svg>`;
}

type Demo = [name: string, brand: string, category: ProductInput['category'], shape: Shape, colour: string,
  skin: ProductInput['skinTypes'], rupees: number, description: string,
  shades?: [string, string][]];

const lips: [string, string][] = [['Rani', '#C2185B'], ['Brick', '#9C3D2E'], ['Rose Nude', '#B9776F'], ['Plum', '#6E2350'], ['Coral', '#E4604E']];
const nails: [string, string][] = [['Marigold', '#F2A900'], ['Peacock', '#0F6E78'], ['Sindoor', '#D0291C'], ['Jamun', '#3F2A63'], ['Mehendi', '#6B7B2A']];

const demo: Demo[] = [
  ['Neem Foaming Face Wash', 'Neem & Co', 'Face', 'tube', '#3E8E5A', ['Oily', 'Combination'], 199, 'A gentle daily wash that clears excess oil without leaving skin tight.'],
  ['Kesar Milk Cleanser', 'Kesar Labs', 'Face', 'bottle', '#F2A900', ['Dry', 'Normal'], 249, 'A creamy cleanser that lifts dust and makeup and keeps skin soft.'],
  ['Matte Sunscreen SPF 50', 'Dhoop', 'Face', 'tube', '#E4604E', ['Oily', 'Combination', 'Normal'], 449, 'Light, no white cast, made for hot afternoons.'],
  ['Hydrating Sunscreen SPF 40', 'Dhoop', 'Face', 'tube', '#2F80B5', ['Dry', 'Sensitive'], 425, 'Sun protection that feels like a light moisturiser.'],
  ['Niacinamide 10% Serum', 'Kesar Labs', 'Face', 'dropper', '#7A6FB0', ['Oily', 'Combination'], 549, 'Helps the look of pores and uneven tone.'],
  ['Hyaluronic Water Serum', 'Monsoon', 'Face', 'dropper', '#4FA3C7', ['Dry', 'Sensitive', 'Normal'], 599, 'A watery serum that holds moisture in thirsty skin.'],
  ['Aloe Cooling Gel', 'Neem & Co', 'Face', 'jar', '#78B159', ['Sensitive', 'Oily', 'Normal'], 179, 'Calms skin after a day in the sun.'],
  ['Ubtan Glow Mask', 'Kesar Labs', 'Face', 'jar', '#C98A2B', ['Normal', 'Combination', 'Dry'], 349, 'Turmeric, gram flour and saffron, ready to use.'],
  ['Velvet Matte Lipstick', 'Shringar', 'Lips', 'lipstick', '#C2185B', [], 399, 'A soft matte that stays through chai.', lips],
  ['Tinted Lip Balm', 'Shringar', 'Lips', 'lipstick', '#E4604E', [], 149, 'Colour and care in one swipe.', lips.slice(0, 3)],
  ['One Coat Nail Paint', 'Rangrez', 'Eyes', 'bottle', '#D0291C', [], 99, 'Full colour in a single coat.', nails],
  ['Smudge-proof Kajal', 'Shringar', 'Eyes', 'lipstick', '#17211F', ['Sensitive'], 199, 'Deep black that does not travel.'],
  ['Lengthening Mascara', 'Rangrez', 'Eyes', 'tube', '#3F2A63', [], 325, 'Longer lashes without clumps.'],
  ['Amla Hair Oil', 'Neem & Co', 'Hair', 'bottle', '#5C7F34', [], 229, 'Cold-pressed amla with coconut oil.'],
  ['Onion Shampoo', 'Monsoon', 'Hair', 'bottle', '#9C3D6B', [], 349, 'For hair that sheds in humid weather.'],
  ['Argan Conditioner', 'Monsoon', 'Hair', 'tube', '#B9772F', [], 375, 'Detangles and smooths frizz.'],
  ['Sandal Body Lotion', 'Kesar Labs', 'Body', 'bottle', '#D4A373', ['Dry', 'Normal'], 299, 'Warm sandalwood scent, all-day softness.'],
  ['Rose Body Wash', 'Gulab Ghar', 'Body', 'bottle', '#D9658B', ['Normal', 'Sensitive'], 275, 'Made with rose water from Kannauj-style distilling.'],
  ['Rose Water Mist', 'Gulab Ghar', 'Face', 'bottle', '#E79AAE', ['Dry', 'Oily', 'Sensitive', 'Normal', 'Combination'], 129, 'A plain, cooling mist.'],
  ['Mogra Eau de Parfum', 'Gulab Ghar', 'Fragrance', 'jar', '#6DA58C', [], 899, 'Jasmine, green stem and a little musk.'],
  ['Oud Night Attar', 'Gulab Ghar', 'Fragrance', 'dropper', '#6B3E26', [], 1299, 'Deep and resinous. A drop is enough.'],
];

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
const { db } = app.get<Database>(DATABASE);
const catalog = app.get(CatalogService);

const email = process.env.SEED_OWNER_EMAIL ?? 'owner@shagun.local';
const password = process.env.SEED_OWNER_PASSWORD ?? 'owner-demo-123';
await createOwner(db, { name: 'Shop Owner', email, password });

await mkdir(artFolder, { recursive: true });
const existing = new Set((await catalog.ownerList()).map((p) => p.name));
let added = 0;
for (const [index, [name, brand, category, shape, colour, skinTypes, rupees, description, shades]] of demo.entries()) {
  const file = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
  await writeFile(artFolder + file, art(shape, colour, brand));
  if (existing.has(name)) continue;
  const price = rupees * 100;
  const mrp = Math.round((rupees * 1.18) / 5) * 500;
  // A few run low, so the owner dashboard has something to show.
  const openingStock = index % 7 === 3 ? 3 : 25;
  await catalog.create({
    name, brand, category, description, skinTypes, active: true, image: `/products/${file}`,
    variants: (shades ?? [['Standard', '']]).map(([label, hex], i) => ({
      label, shadeHex: hex || null, mrp, price, openingStock,
      barcode: `890${String(index).padStart(3, '0')}${String(i).padStart(4, '0')}`,
    })),
  });
  added++;
}
await app.close();
console.log(`Added ${added} products. Owner sign-in: ${email}${process.env.SEED_OWNER_PASSWORD ? '' : ` / ${password}`}`);
