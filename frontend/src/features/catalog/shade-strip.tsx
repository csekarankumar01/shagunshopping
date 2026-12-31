'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useApi } from '../../lib/api';
import { rupees } from '../../lib/money';
import type { Card, ProductPage } from '../types';

/** The shop's tester shelf: every shade side by side; pick one to see what it is. */
export function ShadeStrip({ products }: { products: Card[] }) {
  const shaded = products.filter((p) => p.shades.length > 1);
  const [picked, setPicked] = useState<{ slug: string; hex: string } | null>(null);
  const all = shaded.flatMap((p) => p.shades.map((hex) => ({ slug: p.slug, hex, key: p.id + hex })));
  const current = picked ?? all[0];
  const { data } = useApi<ProductPage>(current ? `/products/${current.slug}` : null);
  if (!current) return null;
  const shade = data?.variants.find((v) => v.shadeHex === current.hex);
  return (
    <section className="tester" aria-label="Try a shade">
      <div className="swatches">
        {all.map((s) => (
          <button
            key={s.key}
            style={{ background: s.hex }}
            aria-label={`Shade ${s.hex} of ${shaded.find((p) => p.slug === s.slug)?.name}`}
            aria-pressed={s.slug === current.slug && s.hex === current.hex}
            onClick={() => setPicked(s)}
          />
        ))}
      </div>
      <p className="tester-label" aria-live="polite">
        {data && shade ? (
          <>
            <b>{shade.label}</b> {data.product.name}, {rupees(shade.price)}{' '}
            <Link href={`/product/${current.slug}?shade=${shade.id}`}>See this shade</Link>
          </>
        ) : ' '}
      </p>
    </section>
  );
}
