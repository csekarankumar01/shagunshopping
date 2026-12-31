'use client';
import { useState } from 'react';
import { Loading, Notice } from '../../../components/ui';
import { day, paymentLabel, statusLabel } from '../../../features/orders/status-label';
import type { Order } from '../../../features/types';
import { api, errorText, useApi } from '../../../lib/api';
import { rupees } from '../../../lib/money';

const actions: Partial<Record<Order['status'], [string, string][]>> = {
  pending_payment: [['cancelled', 'Cancel']],
  placed: [['packed', 'Mark packed'], ['cancelled', 'Cancel']],
  packed: [['shipped', 'Mark shipped'], ['cancelled', 'Cancel']],
  shipped: [['delivered', 'Mark delivered'], ['returned', 'Parcel came back']],
};

export default function OwnerOrders() {
  const [status, setStatus] = useState('');
  const { data, error, reload } = useApi<Order[]>(`/owner/orders${status ? `?status=${status}` : ''}`);
  const [problem, setProblem] = useState('');

  function change(order: Order, next: string) {
    if ((next === 'cancelled' || next === 'returned') && !confirm(`Set order #${order.number} to ${next}?`)) return;
    const link = next === 'shipped' ? prompt('Courier tracking link (optional)') : '';
    if (link === null) return; // Cancel means do not ship.
    const trackingUrl = link.trim() || undefined;
    setProblem('');
    api(`/owner/orders/${order.id}/status`, 'POST', { status: next, trackingUrl }).then(reload, (e) => setProblem(errorText(e)));
  }

  return (
    <div className="stack">
      <h1>Orders</h1>
      <label className="field narrow">
        Show
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          {['placed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned', 'pending_payment', 'expired'].map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </label>
      <Notice>{error?.message ?? problem}</Notice>
      {!data ? <Loading /> : data.length === 0 && <p className="muted">No orders here.</p>}
      <ul className="lines">
        {data?.map((o) => (
          <li key={o.id}>
            <div>
              <b>#{o.number}</b> {o.address.fullName}, {o.address.city} <span className={`tag ${o.status}`}>{statusLabel(o)}</span>
              <p className="muted">{day(o.createdAt)}. {o.items.map((i) => `${i.qty} × ${i.name} (${i.label})`).join(', ')}</p>
              <p className="muted">{rupees(o.total)}, {paymentLabel(o).toLowerCase()}</p>
            </div>
            <span className="row">
              {actions[o.status]?.map(([next, label]) => (
                <button key={next} className={next === 'cancelled' || next === 'returned' ? 'link' : 'button small'} onClick={() => change(o, next)}>{label}</button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
