'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Empty, Loading, Notice } from '../../components/ui';
import { Quantity } from '../../features/catalog/quantity';
import { useStore } from '../../features/session/store';
import { errorText } from '../../lib/api';
import { rupees } from '../../lib/money';

export default function Cart() {
  const { cart, ready, user, setQty } = useStore();
  const [error, setError] = useState('');
  if (!ready || !cart) return <Loading />;
  if (!cart.items.length) {
    return (
      <Empty title="Your bag is empty">
        <p className="muted">Everything at the counter is priced below MRP — go take a look.</p>
        <Link className="button" href="/shop">Start shopping</Link>
      </Empty>
    );
  }
  const change = (id: string, qty: number) => setQty(id, qty).catch((e) => setError(errorText(e)));
  const short = cart.items.some((i) => i.qty > i.available);
  return (
    <>
      <h1>Your bag</h1>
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
              <Quantity qty={i.qty} min={1} max={Math.min(10, i.available)} name={i.name} onChange={(q) => change(i.variantId, q)} />
              <button className="link" onClick={() => change(i.variantId, 0)}>Remove</button>
            </li>
          ))}
        </ul>
        <div className="card bill">
          <dl>
            <dt>Items</dt><dd>{rupees(cart.itemsTotal)}</dd>
            <dt>Delivery, paid online</dt><dd>{cart.deliveryFee ? rupees(cart.deliveryFee) : 'Free'}</dd>
            <dt className="total">Total</dt><dd className="total">{rupees(cart.total)}</dd>
          </dl>
          {cart.codDeliveryFee > cart.deliveryFee && <p className="muted small">Cash on delivery adds {rupees(cart.codDeliveryFee)} delivery on this order.</p>}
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
