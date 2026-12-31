'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Empty, Loading, Notice } from '../../components/ui';
import { useStore } from '../../features/session/store';
import { errorText } from '../../lib/api';
import { rupees } from '../../lib/money';

export default function Cart() {
  const { cart, ready, user, setQty } = useStore();
  const [error, setError] = useState('');
  if (!ready || !cart) return <Loading />;
  if (!cart.items.length) {
    return (
      <Empty title="Your cart is empty">
        <Link className="button" href="/shop">Browse the shop</Link>
      </Empty>
    );
  }
  const change = (id: string, qty: number) => setQty(id, qty).catch((e) => setError(errorText(e)));
  const short = cart.items.some((i) => i.qty > i.available);
  return (
    <>
      <h1>Your cart</h1>
      <Notice>{error}</Notice>
      <div className="split wide">
        <ul className="lines">
          {cart.items.map((i) => (
            <li key={i.variantId}>
              {i.image && <img src={i.image} alt="" />}
              <div>
                <Link href={`/product/${i.slug}`}>{i.name}</Link>
                <p className="muted">{i.label}, {rupees(i.price)} each</p>
                {i.qty > i.available && <p className="low">{i.available ? `Only ${i.available} left` : 'Sold out'}</p>}
              </div>
              <div className="qty">
                <button aria-label={`One less ${i.name}`} onClick={() => change(i.variantId, i.qty - 1)}>−</button>
                <span>{i.qty}</span>
                <button aria-label={`One more ${i.name}`} disabled={i.qty >= Math.min(10, i.available)} onClick={() => change(i.variantId, i.qty + 1)}>+</button>
              </div>
              <button className="link" onClick={() => change(i.variantId, 0)}>Remove</button>
            </li>
          ))}
        </ul>
        <div className="bill">
          <dl>
            <dt>Items</dt><dd>{rupees(cart.itemsTotal)}</dd>
            <dt>Delivery</dt><dd>{cart.deliveryFee ? rupees(cart.deliveryFee) : 'Free'}</dd>
            <dt className="total">Total</dt><dd className="total">{rupees(cart.total)}</dd>
          </dl>
          {short ? <p className="low">Reduce the items marked above to continue.</p> : (
            <Link className="button" href={user ? '/checkout' : '/signin?next=/checkout'}>
              {user ? 'Checkout' : 'Sign in to order'}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
