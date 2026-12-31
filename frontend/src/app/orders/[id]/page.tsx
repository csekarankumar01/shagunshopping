'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Loading, Notice, Require } from '../../../components/ui';
import { day, paymentLabel, statusLabel } from '../../../features/orders/status-label';
import { useStore } from '../../../features/session/store';
import type { Order } from '../../../features/types';
import { api, errorText, useApi } from '../../../lib/api';
import { rupees } from '../../../lib/money';

const steps = ['placed', 'packed', 'shipped', 'delivered'] as const;

function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: order, error, reload } = useApi<Order>(`/orders/${id}`);
  const { refreshCart } = useStore();
  const router = useRouter();
  const [problem, setProblem] = useState('');
  if (error) return <Notice>{error.message}</Notice>;
  if (!order) return <Loading />;
  const reached = steps.indexOf(order.status as (typeof steps)[number]);

  return (
    <div className="stack">
      <h1>Order #{order.number}</h1>
      <p><span className={`tag ${order.status}`}>{statusLabel(order)}</span> {day(order.createdAt)}. {paymentLabel(order)}.</p>
      {reached >= 0 && (
        <ol className="progress">
          {steps.map((s, i) => <li key={s} className={i <= reached ? 'done' : ''}>{s === 'shipped' ? 'On the way' : s[0]!.toUpperCase() + s.slice(1)}</li>)}
        </ol>
      )}
      {order.trackingUrl && <p><a href={order.trackingUrl} rel="noreferrer" target="_blank">Track your parcel</a></p>}
      <div className="bill">
        <dl>
          {order.items.map((i) => (
            <div key={i.id} className="bill-line"><dt>{i.qty} × {i.name} ({i.label})</dt><dd>{rupees(i.price * i.qty)}</dd></div>
          ))}
          <dt>Delivery</dt><dd>{order.deliveryFee ? rupees(order.deliveryFee) : 'Free'}</dd>
          <dt className="total">Total</dt><dd className="total">{rupees(order.total)}</dd>
        </dl>
        <p>{order.address.fullName}, {order.address.line1}, {order.address.city}, {order.address.state} {order.address.pincode}. {order.address.phone}</p>
      </div>
      <Notice>{problem}</Notice>
      <p className="row no-print">
        {order.payment && <Link className="button dark" href={`/pay/${order.id}`}>Pay now</Link>}
        <button className="button ghost" onClick={() => window.print()}>Invoice</button>
        <button
          className="button ghost"
          onClick={() => api(`/orders/${id}/reorder`, 'POST').then(refreshCart).then(() => router.push('/cart'), (e) => setProblem(errorText(e)))}
        >
          Order these again
        </button>
        {['pending_payment', 'placed', 'packed'].includes(order.status) && (
          <button
            className="link"
            onClick={() => confirm('Cancel this order?') && api(`/orders/${id}/cancel`, 'POST').then(reload, (e) => setProblem(errorText(e)))}
          >
            Cancel order
          </button>
        )}
      </p>
    </div>
  );
}

export default function OrderPage() {
  return <Require><OrderDetail /></Require>;
}
