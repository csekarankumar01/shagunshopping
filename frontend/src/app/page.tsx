'use client';
import { BadgeCheck, HeartHandshake, Store, Tag } from 'lucide-react';
import Link from 'next/link';
import { Slideshow } from '../components/slideshow';
import { ProductRail } from '../features/catalog/product-rail';
import { banners, photos, STOREFRONT } from '../features/home/content';
import { Guides } from '../features/home/guides';
import { Reels } from '../features/home/reels';
import { BRANDS, SHOP_NAME, SHOP_YEARS } from '../features/shop/shop-info';
import { TrustRow } from '../features/shop/trust-row';
import type { Card, Facets } from '../features/types';
import { useApi } from '../lib/api';

type List = { products: Card[] };
const values = [
  { icon: BadgeCheck, title: 'Genuine, guaranteed' }, { icon: Tag, title: 'Below MRP' },
  { icon: HeartHandshake, title: 'Family-run' }, { icon: Store, title: 'Since 2000' },
];
const lines: Record<string, string> = {
  Skincare: 'Cleansers, serums and sunscreen for Indian weather', Haircare: 'Wash, mask and style', 'Body Care': 'Washes and lotions for every day',
};

function CategoryRail({ category }: { category: string }) {
  const href = `/shop?category=${encodeURIComponent(category)}`;
  const { data } = useApi<List>(`/products?category=${encodeURIComponent(category)}`);
  return data ? <ProductRail title={`Shop ${category.toLowerCase()}`} text={lines[category]} link={{ href, label: `All ${category.toLowerCase()}` }} products={data.products} /> : null;
}

export default function Home() {
  const trending = useApi<List>('/products?featured=true');
  const newest = useApi<List>('/products');
  const facets = useApi<Facets>('/products/facets').data;
  const picks = trending.data?.products.filter((p) => p.image) ?? [];
  // Brands on the website now are links; the rest are sold at the counter.
  const online = facets?.brands ?? [];
  const brands = [...online, ...BRANDS.filter((b) => !online.includes(b))];
  return (
    <>
      <Slideshow lead label="Highlights" slides={banners} />

      <section className="tiles" aria-label="Shop by category">
        {['Skincare', 'Haircare'].map((c) => (
          <Link key={c} href={`/shop?category=${c}`} className="tile">
            <img src={photos[c]} alt="" loading="lazy" />
            <span><b>Shop {c}</b><span className="button clear">Explore</span></span>
          </Link>
        ))}
      </section>

      <ProductRail
        title="New in" text="Fresh on the shelf at our counter" link={{ href: '/shop', label: 'Shop new arrivals' }}
        products={newest.data?.products} error={newest.error?.message}
      />

      {picks.length > 0 && (
        <Slideshow
          label="Picks from the counter"
          slides={picks.slice(0, 3).map((p) => ({ image: p.image!, eyebrow: p.brand, title: p.name, href: `/product/${p.slug}`, action: 'Shop now', product: true }))}
        />
      )}

      <ProductRail
        title="Trending now" text="Handpicked by the shop" link={{ href: '/shop?featured=true', label: 'Shop trending' }}
        products={trending.data?.products} error={trending.error?.message}
      />
      <Reels products={trending.data?.products} />
      {facets?.categories.map((c) => <CategoryRail key={c} category={c} />)}

      <section className="marquee" aria-label="Brands at our counter">
        <div>
          {[0, 1].map((copy) => (
            // The second copy only makes the loop seamless.
            <ul key={copy} aria-hidden={copy === 1}>
              {brands.map((b) => (
                <li key={b}>{online.includes(b) ? <Link href={`/shop?brand=${encodeURIComponent(b)}`} tabIndex={copy ? -1 : 0}>{b}</Link> : b}</li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      <section className="story">
        <img src={STOREFRONT} alt="The Shagun shop front in Meerut" loading="lazy" />
        <div>
          <p className="slide-eyebrow">{SHOP_YEARS} years of trust</p>
          <h2>Our story</h2>
          <p>
            {SHOP_NAME} is run by the same family that has served customers at our Meerut counter for {SHOP_YEARS} years. We buy
            directly from authorised brand distributors, which is how every product here is 100% genuine and still priced below MRP.
          </p>
          <ul>{values.map(({ icon: Icon, title }) => <li key={title}><Icon size={28} strokeWidth={1.25} />{title}</li>)}</ul>
          <Link href="/about" className="button clear">Read our story</Link>
        </div>
      </section>

      <Guides />
      <TrustRow />
    </>
  );
}
