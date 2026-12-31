'use client';
import Link from 'next/link';
import { Loading, Notice } from '../components/ui';
import { ProductGrid } from '../features/catalog/product-card';
import { ShadeStrip } from '../features/catalog/shade-strip';
import type { Card } from '../features/types';
import { useApi } from '../lib/api';

export default function Home() {
  const { data, error } = useApi<{ products: Card[] }>('/products');
  return (
    <>
      <section className="hero">
        <h1>Try the shade before you pick it.</h1>
        <p>The tester shelf from our Meerut shop, online. Everything is below MRP.</p>
      </section>
      {data && <ShadeStrip products={data.products} />}
      <section>
        <h2>What is your skin like?</h2>
        <div className="chips">
          {['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'].map((s) => (
            <Link key={s} href={`/shop?skin=${s}`} className="chip">{s}</Link>
          ))}
        </div>
      </section>
      <section>
        <h2>New on the shelf</h2>
        <Notice>{error?.message}</Notice>
        {data ? <ProductGrid products={data.products.slice(0, 12)} /> : !error && <Loading />}
      </section>
    </>
  );
}
