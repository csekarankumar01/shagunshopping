'use client';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Empty, Eyebrow, Loading, Notice } from '../../components/ui';
import { ProductGrid } from '../../features/catalog/product-card';
import type { Card } from '../../features/types';
import { useApi } from '../../lib/api';

type Facets = { categories: string[]; brands: string[] };

function Shop() {
  const params = useSearchParams();
  const router = useRouter();
  const facets = useApi<Facets>('/products/facets').data;
  const { data, error } = useApi<{ products: Card[]; pages: number }>(`/products?${params}`);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const page = Number(params.get('page') ?? 1);
  const [q, category, brand] = ['q', 'category', 'brand'].map((k) => params.get(k) ?? '');

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    router.push(`/shop?${next}`);
  };
  const chips = (key: string, title: string, options: string[] = []) => (
    <div>
      <Eyebrow>{title}</Eyebrow>
      <div className="chips">
        {options.map((o) => (
          <button key={o} className="chip" aria-pressed={params.get(key) === o} onClick={() => set(key, params.get(key) === o ? '' : o)}>{o}</button>
        ))}
      </div>
    </div>
  );
  const active = ([['q', q && `"${q}"`], ['category', category], ['brand', brand]] as const).filter(([, label]) => label);

  return (
    <div>
      <div className="shop-head">
        <div>
          <h1>{category || brand || 'All products'}</h1>
          <form
            key={q}
            className="search"
            onSubmit={(e) => { e.preventDefault(); set('q', String(new FormData(e.currentTarget).get('q')).trim()); }}
          >
            <Search size={16} aria-hidden />
            <input name="q" defaultValue={q} placeholder="Search catalogue..." aria-label="Search catalogue" />
          </form>
        </div>
        <div className="row">
          <button className="button ghost small" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
            <SlidersHorizontal size={14} /> Filters
          </button>
          <select aria-label="Sort products" value={params.get('sort') ?? 'new'} onChange={(e) => set('sort', e.target.value)}>
            <option value="new">Newest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
      </div>
      {active.length > 0 && (
        <p className="row">
          {active.map(([key, label]) => <button key={key} className="chip" onClick={() => set(key, '')}>{label} <X size={12} /></button>)}
          <Link href="/shop">Clear all</Link>
        </p>
      )}
      {filtersOpen && (
        <aside className="card filters">
          {chips('category', 'Category', facets?.categories)}
          {chips('brand', 'Brand', facets?.brands)}
        </aside>
      )}
      <Notice>{error?.message}</Notice>
      {!data ? !error && <Loading /> : data.products.length === 0 ? (
        <Empty title="Nothing here yet">
          <p className="muted">Try a different search or clear the filters.</p>
          <Link className="button" href="/shop">Browse everything</Link>
        </Empty>
      ) : (
        <>
          <ProductGrid products={data.products} />
          {data.pages > 1 && (
            <p className="row pager">
              <button className="button ghost small" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Previous</button>
              <b>Page {page} of {data.pages}</b>
              <button className="button ghost small" disabled={page >= data.pages} onClick={() => set('page', String(page + 1))}>Next</button>
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default function ShopPage() {
  return <Suspense><Shop /></Suspense>;
}
