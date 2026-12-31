'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Empty, Loading, Notice } from '../../components/ui';
import { ProductGrid } from '../../features/catalog/product-card';
import type { Card } from '../../features/types';
import { useApi } from '../../lib/api';

type Facets = { categories: string[]; skinTypes: string[]; brands: string[] };

function Shop() {
  const params = useSearchParams();
  const router = useRouter();
  const facets = useApi<Facets>('/products/facets').data;
  const { data, error } = useApi<{ products: Card[]; total: number; pages: number }>(`/products?${params}`);
  const page = Number(params.get('page') ?? 1);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    router.push(`/shop?${next}`);
  };

  const filter = (key: string, label: string, all: string, options: [string, string][]) => (
    <label className="field">
      {label}
      <select value={params.get(key) ?? ''} onChange={(e) => set(key, e.target.value)}>
        <option value="">{all}</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );
  const same = (list: string[] = []) => list.map((v) => [v, v] as [string, string]);

  return (
    <>
      <h1>{params.get('q') ? `Results for “${params.get('q')}”` : 'Shop'}</h1>
      <div className="filters">
        {filter('category', 'Category', 'All', same(facets?.categories))}
        {filter('skin', 'Skin type', 'Any', same(facets?.skinTypes))}
        {filter('brand', 'Brand', 'All', same(facets?.brands))}
        {filter('sort', 'Sort by', 'Best match', [['new', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']])}
      </div>
      <Notice>{error?.message}</Notice>
      {!data ? !error && <Loading /> : data.total === 0 ? (
        <Empty title="Nothing matches">
          <button className="button" onClick={() => router.push('/shop')}>Clear all filters</button>
        </Empty>
      ) : (
        <>
          <p className="muted">{data.total} {data.total === 1 ? 'product' : 'products'}</p>
          <ProductGrid products={data.products} />
          {data.pages > 1 && (
            <p className="row">
              <button className="button ghost" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Previous</button>
              Page {page} of {data.pages}
              <button className="button ghost" disabled={page >= data.pages} onClick={() => set('page', String(page + 1))}>Next</button>
            </p>
          )}
        </>
      )}
    </>
  );
}

export default function ShopPage() {
  return <Suspense><Shop /></Suspense>;
}
