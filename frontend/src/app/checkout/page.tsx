'use client';
import type { Address } from '@shagun/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { Photo } from '../../components/photo';
import { Empty, Loading, Notice, Require } from '../../components/ui';
import { AddressFields } from '../../features/orders/address-form';
import { useStore } from '../../features/session/store';
import type { Order } from '../../features/types';
import { api, ApiError, errorText, useApi } from '../../lib/api';
import { rupees } from '../../lib/money';

type Saved = Address & { id: string };

function Checkout() {
  const { cart, refreshCart } = useStore();
  const { data: saved, reload } = useApi<Saved[]>('/addresses');
  const router = useRouter();
  const [addressId, setAddressId] = useState<string>();
  const [method, setMethod] = useState<'online' | 'cod'>('online');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // One key per visit to checkout, so pressing twice places one order.
  const key = useRef(crypto.randomUUID());

  if (!cart || !saved) return <Loading />;
  if (!cart.items.length) return <Empty title="Your bag is empty"><Link className="button dark" href="/shop">Browse the shop</Link></Empty>;
  const chosen = addressId ?? saved[0]?.id ?? 'new';
  const delivery = method === 'cod' ? cart.codDeliveryFee : cart.deliveryFee;
  const total = method === 'cod' ? cart.codTotal : cart.total;

  async function place(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      let address: Address | undefined = saved!.find((a) => a.id === chosen);
      if (!address) {
        const data = Object.fromEntries(new FormData(event.currentTarget)) as unknown as Address;
        const added = await api<Saved>('/addresses', 'POST', data);
        // Chosen from now on, so a retry does not save it twice.
        setAddressId(added.id);
        reload();
        address = added;
      }
      const { fullName, phone, line1, line2, city, state, pincode } = address;
      const { order } = await api<{ order: Order }>('/orders', 'POST', {
        address: { fullName, phone, line1, line2: line2 ?? undefined, city, state, pincode },
        paymentMethod: method,
        idempotencyKey: key.current,
      });
      await refreshCart();
      // The order's own method: a resend after a lost reply returns the first order, whatever is selected now.
      router.push(order.paymentMethod === 'online' ? `/pay/${order.id}` : `/orders/${order.id}`);
    } catch (e) {
      // If the reply was lost the order may exist, so only a definite refusal gets a new key.
      if (!(e instanceof ApiError) || e.status !== 0) key.current = crypto.randomUUID();
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <form className="split wide" onSubmit={place}>
      <div className="stack">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/cart">Bag</Link> / Checkout / Payment</nav>
        <h1>Checkout</h1>
        <h2>Deliver to</h2>
        {saved.map((a) => (
          <label key={a.id} className="choice">
            <input type="radio" name="addressChoice" checked={chosen === a.id} onChange={() => setAddressId(a.id)} />
            <span><b>{a.fullName}</b>, {a.line1}, {a.city} {a.pincode}. {a.phone}</span>
          </label>
        ))}
        {saved.length > 0 && (
          <label className="choice">
            <input type="radio" name="addressChoice" checked={chosen === 'new'} onChange={() => setAddressId('new')} />
            <span>A new address</span>
          </label>
        )}
        {chosen === 'new' && <AddressFields />}
        <h2>Pay by</h2>
        <label className="choice">
          <input type="radio" name="method" checked={method === 'online'} onChange={() => setMethod('online')} />
          <span><b>Online</b> (UPI, card or netbanking)</span>
        </label>
        <label className="choice">
          <input type="radio" name="method" disabled={!cart.codAllowed} checked={method === 'cod'} onChange={() => setMethod('cod')} />
          <span><b>Cash on delivery</b>{!cart.codAllowed && ' is not available for an order this large'}</span>
        </label>
      </div>
      <div className="bill">
        <h2>Your order</h2>
        <dl>
          {cart.items.map((i) => (
            <div key={i.variantId} className="bill-line with-photo"><dt><Photo src={i.image} width={120} name="" /><span>{i.qty} × {i.name}</span></dt><dd>{rupees(i.price * i.qty)}</dd></div>
          ))}
          <dt>Delivery</dt><dd>{delivery ? rupees(delivery) : 'Free'}</dd>
          <dt className="total">Total</dt><dd className="total">{rupees(total)}</dd>
        </dl>
        <Notice>{error}</Notice>
        <button className="button dark big" disabled={busy}>{method === 'cod' ? 'Place order' : 'Continue to payment'}</button>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  return <Require><Checkout /></Require>;
}
