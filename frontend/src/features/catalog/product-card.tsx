'use client';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Photo } from '../../components/photo';
import { Price } from '../../components/ui';
import { errorText } from '../../lib/api';
import { discount } from '../../lib/money';
import { useStore } from '../session/store';
import type { Card } from '../types';
import { Quantity } from './quantity';

export function ProductCard({ product }: { product: Card }) {
  const { setQty, qtyOf, add } = useStore();
  const [error, setError] = useState('');
  const { variantId } = product;
  const href = `/product/${product.slug}`;
  const qty = variantId ? qtyOf(variantId) : 0;
  const off = discount(product.price, product.mrp);
  const soldOut = product.available <= 0;
  const run = (work: Promise<void>) => work.then(() => setError(''), (e) => setError(errorText(e)));
  return (
    <article className="item">
      <div className="item-photo">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          <Photo src={product.image} name={product.brand} />
          {product.hoverImage && <Photo className="second" src={product.hoverImage} name="" />}
        </Link>
        {soldOut ? <b className="save dark">Sold out</b> : off > 0 && <b className="save">Save {off}%</b>}
        {!soldOut && (
          <div className={qty > 0 ? 'item-add in-bag' : 'item-add'}>
            {!variantId ? <Link className="button white small" href={href} aria-label={`Choose an option of ${product.name}`}>Options</Link>
              : qty > 0 ? <Quantity qty={qty} max={Math.min(10, product.available)} name={product.name} onChange={(next) => run(setQty(variantId, next))} />
              : <button className="button white small" aria-label={`Quick add ${product.name}`} onClick={() => run(add(variantId, 1))}><Plus size={16} /> <span>Add</span></button>}
          </div>
        )}
      </div>
      <p className="brand">{product.brand}</p>
      <h3><Link href={href}>{product.name}</Link></h3>
      <Price price={product.price} mrp={product.mrp} />
      {error && <span className="notice bad" role="alert">{error}</span>}
    </article>
  );
}

export const ProductGrid = ({ products }: { products: Card[] }) => (
  <div className="grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
);

/** Grey shapes where the products will be. */
export const CardsLoading = ({ className = 'grid' }: { className?: string }) => (
  <div className={className} role="status" aria-label="Loading products">
    {Array.from({ length: 4 }, (_, i) => <div key={i} className="item ghost-item"><div className="item-photo" /><i /><i /></div>)}
  </div>
);
