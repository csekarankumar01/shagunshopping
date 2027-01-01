'use client';
import Link from 'next/link';
import { Loading, Notice } from '../../components/ui';
import { useApi } from '../../lib/api';
import { rupees } from '../../lib/money';

type Dashboard = {
  toPack: number; refundsPending: number; onlineToday: number; counterToday: number;
  lowStock: { variantId: string; name: string; label: string; available: number }[];
  topSellers: { name: string; units: number }[];
};

export default function Today() {
  const { data, error } = useApi<Dashboard>('/owner/dashboard');
  if (error) return <Notice>{error.message}</Notice>;
  if (!data) return <Loading />;
  return (
    <div className="stack">
      <h1>Today</h1>
      <dl className="figures">
        <div><dt>Sold online</dt><dd>{rupees(data.onlineToday)}</dd></div>
        <div><dt>Sold at the counter</dt><dd>{rupees(data.counterToday)}</dd></div>
        <div><dt><Link href="/owner/orders">Orders to pack</Link></dt><dd>{data.toPack}</dd></div>
        <div><dt>Refunds in progress</dt><dd>{data.refundsPending}</dd></div>
      </dl>
      <div className="split">
        <section>
          <h2>Running low</h2>
          {data.lowStock.length === 0 && <p className="muted">Everything is stocked.</p>}
          <ul className="lines">
            {data.lowStock.map((s) => <li key={s.variantId}><div>{s.name} <span className="muted">{s.label}</span></div><b className="low">{s.available} left</b></li>)}
          </ul>
        </section>
        <section>
          <h2>Best sellers, last 30 days</h2>
          {data.topSellers.length === 0 && <p className="muted">No sales yet.</p>}
          <ul className="lines">
            {data.topSellers.map((s) => <li key={s.name}><div>{s.name}</div><b>{s.units}</b></li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
