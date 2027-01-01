'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Drawer, DrawerHead } from '../../components/drawer';
import { Photo } from '../../components/photo';
import { Notice, Price } from '../../components/ui';
import { errorText, useApi } from '../../lib/api';
import { rupees } from '../../lib/money';
import { useStore } from '../session/store';
import type { CartView, ProductPage } from '../types';
import { CartLines, CheckoutLink } from './cart-lines';
import { DeliveryBar } from './delivery-bar';

function Suggestions({ cart }: { cart: CartView }) {
  const { add } = useStore();
  const [error, setError] = useState('');
  const { data } = useApi<ProductPage>(`/products/${cart.items[0]!.slug}`);
  const inBag = new Set(cart.items.map((i) => i.slug));
  const products = data?.related.filter((p) => !inBag.has(p.slug) && p.available > 0) ?? [];
  if (!products.length) return null;
  return (
    <section className="suggestions">
      <h3>You may also like</h3>
      <Notice>{error}</Notice>
      <ul>
        {products.map((p) => (
          <li key={p.id}>
            <Photo src={p.image} width={200} name={p.brand} />
            <div>
              <Link href={`/product/${p.slug}`}>{p.name}</Link>
              <Price price={p.price} mrp={p.mrp} />
              {p.variantId && <button className="button ghost small" aria-label={`Add ${p.name}`} onClick={() => add(p.variantId!, 1).catch((e) => setError(errorText(e)))}>+ Add</button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CartDrawer() {
  const { cart, cartOpen, closeCart } = useStore();
  const path = usePathname();
  useEffect(() => closeCart(), [path, closeCart]);
  const count = cart?.items.reduce((n, i) => n + i.qty, 0) ?? 0;
  const saved = cart?.items.reduce((sum, i) => sum + (i.mrp - i.price) * i.qty, 0) ?? 0;

  return (
    <Drawer open={cartOpen} onClose={closeCart} side="right" label="Your bag">
      <DrawerHead title={`Your bag (${count})`} onClose={closeCart} />
      {cart && <DeliveryBar cart={cart} />}
      {!cart?.items.length ? (
        <div className="empty">
          <h3>Your bag is empty</h3>
          <p className="muted">Everything at the counter is priced below MRP. Go take a look.</p>
          <Link className="button dark" href="/shop" onClick={closeCart}>Start shopping</Link>
        </div>
      ) : (
        <>
          <div className="drawer-body">
            <CartLines />
            {cartOpen && <Suggestions key={cart.items[0]!.slug} cart={cart} />}
          </div>
          <div className="drawer-foot">
            {saved > 0 && <p className="saved">You save {rupees(saved)} on MRP</p>}
            <p className="row total"><span>Total</span><b>{rupees(cart.total)}</b></p>
            <p className="muted small">{cart.deliveryFee ? `Includes ${rupees(cart.deliveryFee)} delivery` : 'Free delivery'} when paid online. Taxes included.</p>
            <CheckoutLink />
            <Link className="underline" href="/cart">View full bag</Link>
          </div>
        </>
      )}
    </Drawer>
  );
}
