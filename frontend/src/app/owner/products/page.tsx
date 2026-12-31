'use client';
import Link from 'next/link';
import { Loading, Notice } from '../../../components/ui';
import type { Card } from '../../../features/types';
import { useApi } from '../../../lib/api';
import { rupees } from '../../../lib/money';

export default function OwnerProducts() {
  const { data, error } = useApi<Card[]>('/owner/products');
  return (
    <div className="stack">
      <h1>Products</h1>
      <p><Link className="button dark" href="/owner/products/new">Add a product</Link></p>
      <Notice>{error?.message}</Notice>
      {!data && !error && <Loading />}
      <ul className="lines">
        {data?.map((p) => (
          <li key={p.id}>
            {p.image && <img src={p.image} alt="" />}
            <div>
              <Link href={`/owner/products/${p.id}`}>{p.name}</Link>
              <p className="muted">{p.brand}, {p.category}{p.active === false && ', hidden from the shop'}</p>
            </div>
            <span>{p.available} in stock</span>
            <b>{rupees(p.price)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
