'use client';
import Link from 'next/link';
import { Empty, Loading, Notice, Require } from '../../components/ui';
import { day, statusLabel } from '../../features/orders/status-label';
import type { Order } from '../../features/types';
import { useApi } from '../../lib/api';
import { rupees } from '../../lib/money';

function Orders() {
  const { data, error } = useApi<Order[]>('/orders');
  if (error) return <Notice>{error.message}</Notice>;
  if (!data) return <Loading />;
  if (!data.length) return <Empty title="No orders yet"><Link className="button dark" href="/shop">Browse the shop</Link></Empty>;
  return (
    <>
      <h1>Your orders</h1>
      <ul className="lines">
        {data.map((o) => (
          <li key={o.id}>
            <div>
              <Link href={`/orders/${o.id}`}>Order #{o.number}</Link>
              <p className="muted">{day(o.createdAt)}: {o.items.map((i) => i.name).join(', ')}</p>
            </div>
            <span className={`tag ${o.status}`}>{statusLabel(o)}</span>
            <b>{rupees(o.total)}</b>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function OrdersPage() {
  return <Require><Orders /></Require>;
}
