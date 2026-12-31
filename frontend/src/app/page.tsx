'use client';
import { ArrowRight, BadgeCheck, Banknote, Sparkles, Truck } from 'lucide-react';
import Link from 'next/link';
import { Eyebrow, Loading, Notice } from '../components/ui';
import { ProductGrid } from '../features/catalog/product-card';
import { collections } from '../features/home/content';
import { Guides } from '../features/home/guides';
import { BRANDS, SHOP_NAME, SHOP_YEARS } from '../features/shop/shop-info';
import type { Card } from '../features/types';
import { useApi } from '../lib/api';

const promises = [
  { icon: BadgeCheck, title: 'Genuine, guaranteed', text: 'Sourced only from authorised distributors.' },
  { icon: Banknote, title: 'Pay how you like', text: 'UPI, cards, netbanking or cash on delivery.' },
  { icon: Truck, title: 'NCR Delivery', text: 'Free delivery on orders over ₹1499.' },
];

export default function Home() {
  const { data, error } = useApi<{ products: Card[] }>('/products?featured=true');
  return (
    <>
      <section className="hero">
        <img src="/shagun_storefront.jpg" alt="The Shagun shop front" fetchPriority="high" />
        <div className="wrap">
          <Eyebrow>India&apos;s leading multi-brand store</Eyebrow>
          <h1>Unleash your<br /><span className="gradient">boldest</span> self.</h1>
          <Link href="/shop" className="button big">Shop bestsellers <ArrowRight size={18} /></Link>
        </div>
      </section>

      <section className="marquee" aria-label="Brands we stock">
        <div>
          {[0, 1].map((copy) => BRANDS.map((brand) => (
            // The second copy only makes the loop seamless.
            <Link key={copy + brand} href={`/shop?brand=${encodeURIComponent(brand)}`} aria-hidden={copy === 1} tabIndex={copy ? -1 : 0}>
              {brand}<i />
            </Link>
          )))}
        </div>
      </section>

      <section className="wrap collections">
        {collections.map((c) => (
          <Link key={c.title} href={c.href} className="collection">
            <img src={c.image} alt="" />
            <span className="pill"><Sparkles size={12} /> {c.tag}</span>
            <h2>{c.title}</h2>
            <p>{c.text}</p>
            <strong>Shop collection <ArrowRight size={14} /></strong>
          </Link>
        ))}
      </section>

      <section className="wrap">
        <div className="heading">
          <h2>Trending now</h2>
          <Link href="/shop" className="more">View all <ArrowRight size={14} /></Link>
        </div>
        <Notice>{error?.message}</Notice>
        {data ? <ProductGrid products={data.products.slice(0, 8)} row /> : !error && <Loading />}
      </section>

      <Guides />

      <section className="story">
        <div className="wrap">
          <div>
            <Eyebrow>{SHOP_YEARS} years of trust</Eyebrow>
            <h2>From our store <br /><span>to your door.</span></h2>
            <p className="muted">
              {SHOP_NAME} is run by the same family that has served customers at our Meerut counter for {SHOP_YEARS} successful
              years. We buy directly from authorised brand distributors, which is how every product here is 100% genuine and
              still priced below MRP. If anything ever feels off, call us — a real person picks up.
            </p>
          </div>
          <ul>
            {promises.map(({ icon: Icon, title, text }) => (
              <li key={title}><Icon size={22} /><b>{title}</b><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
