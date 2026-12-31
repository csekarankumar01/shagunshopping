'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Price } from '../../components/ui';
import { errorText } from '../../lib/api';
import { useStore } from '../session/store';
import type { Card } from '../types';

export function ProductCard({ product }: { product: Card }) {
  const { setQty, qtyOf } = useStore();
  const [error, setError] = useState('');
  const { variantId } = product;
  const href = `/product/${product.slug}`;
  return (
    <article className="item">
      <Link href={href} className="shelf" tabIndex={-1} aria-hidden="true">
        {product.image && <img src={product.image} alt="" loading="lazy" />}
      </Link>
      <p className="muted">{product.brand}</p>
      <h3><Link href={href}>{product.name}</Link></h3>
      {product.shades.length > 1 && (
        <p className="dots" aria-label={`${product.shades.length} shades`}>
          {product.shades.map((hex) => <i key={hex} style={{ background: hex }} />)}
        </p>
      )}
      <Price price={product.price} mrp={product.mrp} />
      {product.available <= 0 ? (
        <span className="muted">Sold out</span>
      ) : variantId ? (
        <button
          className="button small"
          onClick={() => setQty(variantId, qtyOf(variantId) + 1).catch((e) => setError(errorText(e)))}
        >
          {qtyOf(variantId) ? `In cart: ${qtyOf(variantId)}. Add one` : 'Add to cart'}
        </button>
      ) : (
        <Link className="button small ghost" href={href}>Choose a shade</Link>
      )}
      {error && <span className="notice bad">{error}</span>}
    </article>
  );
}

export const ProductGrid = ({ products }: { products: Card[] }) => (
  <div className="grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
);
