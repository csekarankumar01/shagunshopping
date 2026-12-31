'use client';
import Link from 'next/link';
import { Scroller } from '../../components/scroller';
import { Notice } from '../../components/ui';
import type { Card } from '../types';
import { CardsLoading, ProductCard } from './product-card';

type Props = { title: string; text?: string; link?: { href: string; label: string }; products?: Card[]; error?: string };

/** A titled row of products. It disappears when there is nothing to show. */
export function ProductRail({ title, text, link, products, error }: Props) {
  if (products?.length === 0) return null;
  return (
    <section className="rail">
      <div className="rail-head">
        <div><h2>{title}</h2>{text && <p className="muted">{text}</p>}</div>
        {link && <Link className="underline" href={link.href}>{link.label}</Link>}
      </div>
      <Notice>{error}</Notice>
      {products ? <Scroller label={title}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</Scroller>
        : !error && <CardsLoading className="scroller-row" />}
    </section>
  );
}
