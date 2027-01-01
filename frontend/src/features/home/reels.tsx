'use client';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { Photo } from '../../components/photo';
import { Scroller } from '../../components/scroller';
import { rupees } from '../../lib/money';
import type { Card } from '../types';

/** Tall story-like cards made from each product's own second photo. */
export function Reels({ products }: { products?: Card[] }) {
  const shown = products?.filter((p) => p.hoverImage) ?? [];
  if (!shown.length) return null;
  return (
    <section className="rail">
      <div className="rail-head"><div><h2>Up close</h2><p className="muted">Tap a story to shop it</p></div></div>
      <Scroller label="Up close" className="reels">
        {shown.map((p) => (
          <Link key={p.id} href={`/product/${p.slug}`} className="reel">
            <Photo className="backdrop" src={p.hoverImage} width={200} name="" />
            <Photo className="reel-photo" src={p.hoverImage} name={p.brand} />
            <span className="reel-pill">
              <Photo src={p.image} width={120} name="" />
              <span><b>{p.name}</b>{rupees(p.price)}</span>
              <ShoppingBag size={16} aria-hidden />
            </span>
          </Link>
        ))}
      </Scroller>
    </section>
  );
}
