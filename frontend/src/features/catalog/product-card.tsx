'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Price } from '../../components/ui';
import { errorText } from '../../lib/api';
import { useStore } from '../session/store';
import type { Card } from '../types';
import { Quantity } from './quantity';

export function ProductCard({ product }: { product: Card }) {
  const { setQty, qtyOf } = useStore();
  const [error, setError] = useState('');
  const { variantId } = product;
  const href = `/product/${product.slug}`;
  const qty = variantId ? qtyOf(variantId) : 0;
  const change = (next: number) => setQty(variantId!, next).then(() => setError(''), (e) => setError(errorText(e)));
  return (
    <article className="card item">
      <Link href={href} className="photo" tabIndex={-1} aria-hidden="true">
        {product.image ? <img src={product.image} alt="" loading="lazy" /> : <span>{product.brand}</span>}
        {product.available <= 0 && <b>Out of stock</b>}
      </Link>
      <div className="item-text">
        <p className="brand">{product.brand}</p>
        <h3><Link href={href}>{product.name}</Link></h3>
        <Price price={product.price} mrp={product.mrp} />
        {product.available <= 0 ? (
          <button className="add" disabled>Out of stock</button>
        ) : !variantId ? (
          <Link className="add" href={href}>Choose an option</Link>
        ) : qty > 0 ? (
          <Quantity qty={qty} max={Math.min(10, product.available)} name={product.name} onChange={change} />
        ) : (
          <button className="add" onClick={() => change(1)}>Add to cart</button>
        )}
        {error && <span className="notice bad">{error}</span>}
      </div>
    </article>
  );
}

export const ProductGrid = ({ products, row }: { products: Card[]; row?: boolean }) => (
  <div className={row ? 'grid four' : 'grid'}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
);
