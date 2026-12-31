'use client';
import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Photo } from '../../components/photo';
import { Notice, Price } from '../../components/ui';
import { errorText } from '../../lib/api';
import { Quantity } from '../catalog/quantity';
import { useStore } from '../session/store';

export function CartLines() {
  const { cart, setQty } = useStore();
  const [error, setError] = useState('');
  const change = (id: string, qty: number) => setQty(id, qty).then(() => setError(''), (e) => setError(errorText(e)));
  return (
    <>
      <Notice>{error}</Notice>
      <ul className="bag-lines">
        {cart?.items.map((i) => (
          <li key={i.variantId}>
            <Link href={`/product/${i.slug}`} tabIndex={-1} aria-hidden="true"><Photo src={i.image} width={300} name={i.brand} /></Link>
            <div>
              <Link href={`/product/${i.slug}`}>{i.name}</Link>
              <p className="muted small">{i.label}</p>
              <Price price={i.price} mrp={i.mrp} />
              {i.qty > i.available && <p className="low">{i.available ? `Only ${i.available} left` : 'Sold out'}</p>}
              <div className="row">
                <Quantity qty={i.qty} min={1} max={Math.min(10, i.available)} name={i.name} onChange={(q) => change(i.variantId, q)} />
                <button className="icon" aria-label={`Remove ${i.name}`} title="Remove" onClick={() => change(i.variantId, 0)}><Trash2 size={18} /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The one way to checkout, from the drawer or the bag page. */
export function CheckoutLink() {
  const { cart, user } = useStore();
  if (cart?.items.some((i) => i.qty > i.available)) return <p className="low">Reduce the items marked above to continue.</p>;
  return <Link className="button dark big" href={user ? '/checkout' : '/signin?next=/checkout'}>{user ? 'Checkout' : 'Sign in to order'}</Link>;
}
