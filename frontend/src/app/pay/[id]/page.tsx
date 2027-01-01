'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Empty, Loading, Notice, Require } from '../../../components/ui';
import { useStore } from '../../../features/session/store';
import type { Order } from '../../../features/types';
import { api, errorText, useApi } from '../../../lib/api';
import { rupees } from '../../../lib/money';

type Razorpay = new (options: object) => { open(): void };

function loadRazorpay() {
  return new Promise<Razorpay>((resolve, reject) => {
    const ready = () => resolve((window as unknown as { Razorpay: Razorpay }).Razorpay);
    if ('Razorpay' in window) return ready();
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = ready;
    script.onerror = () => reject(new Error('Could not open the payment window. Please try again.'));
    document.body.append(script);
  });
}

function Pay() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { refreshCart } = useStore();
  const { data: order, error } = useApi<Order>(`/orders/${id}`);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  if (error) return <Notice>{error.message}</Notice>;
  if (!order) return <Loading />;
  if (!order.payment) {
    return <Empty title="Nothing left to pay here"><Link className="button dark" href={`/orders/${id}`}>See your order</Link></Empty>;
  }
  const { payment } = order;

  const done = async () => {
    await refreshCart();
    router.push(`/orders/${id}`);
  };
  const run = (work: () => Promise<unknown>) => {
    setBusy(true);
    setProblem('');
    work().catch((e) => { setProblem(errorText(e)); setBusy(false); });
  };
  const test = (outcome: 'success' | 'failure') => run(async () => {
    await api(`/payments/test/${id}`, 'POST', { outcome });
    await done();
  });
  const razorpay = () => run(async () => {
    const Checkout = await loadRazorpay();
    new Checkout({
      key: payment.keyId,
      order_id: payment.gatewayOrderId,
      amount: payment.amount,
      name: 'ShagunShopping',
      handler: (r: { razorpay_payment_id: string; razorpay_signature: string }) =>
        run(async () => {
          await api('/payments/verify', 'POST', { orderId: id, gatewayPaymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
          await done();
        }),
      modal: { ondismiss: () => setBusy(false) },
    }).open();
  });

  return (
    <div className="narrow stack">
      <h1>Pay {rupees(order.total)}</h1>
      <p>Your items are held for you until {new Date(order.expiresAt!).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.</p>
      <Notice>{problem}</Notice>
      {payment.provider === 'test' ? (
        <>
          <p className="muted">Test payment page. No money moves.</p>
          <button className="button dark big" disabled={busy} onClick={() => test('success')}>Pay successfully</button>
          <button className="button ghost big" disabled={busy} onClick={() => test('failure')}>Simulate a failed payment</button>
        </>
      ) : <button className="button dark big" disabled={busy} onClick={razorpay}>Pay with Razorpay</button>}
    </div>
  );
}

export default function PayPage() {
  return <Require><Pay /></Require>;
}
