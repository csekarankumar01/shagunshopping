'use client';
import Link from 'next/link';
import { Empty, Loading, Notice } from '../../components/ui';
import { CartLines, CheckoutLink } from '../../features/cart/cart-lines';
import { DeliveryBar } from '../../features/cart/delivery-bar';
import { useStore } from '../../features/session/store';
import { rupees } from '../../lib/money';

export default function Cart() {
  const { cart, ready } = useStore();
  if (!ready) return <Loading />;
  if (!cart) return <Notice>Could not load your bag. Check your connection and reload the page.</Notice>;
  if (!cart.items.length) {
    return (
      <Empty title="Your bag is empty">
        <p className="muted">Everything at the counter is priced below MRP. Go take a look.</p>
        <Link className="button dark" href="/shop">Start shopping</Link>
      </Empty>
    );
  }
  return (
    <>
      <h1>Your bag</h1>
      <div className="split wide">
        <div><CartLines /></div>
        <div className="bill">
          <DeliveryBar cart={cart} />
          <dl>
            <dt>Items</dt><dd>{rupees(cart.itemsTotal)}</dd>
            <dt>Delivery, paid online</dt><dd>{cart.deliveryFee ? rupees(cart.deliveryFee) : 'Free'}</dd>
            <dt className="total">Total</dt><dd className="total">{rupees(cart.total)}</dd>
          </dl>
          {cart.codDeliveryFee > cart.deliveryFee && <p className="muted small">Cash on delivery adds {rupees(cart.codDeliveryFee)} delivery on this order.</p>}
          <CheckoutLink />
        </div>
      </div>
    </>
  );
}
