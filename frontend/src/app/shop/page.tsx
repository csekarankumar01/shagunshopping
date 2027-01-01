'use client';
import { BadgeCheck, SlidersHorizontal, Tag, Truck, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Drawer, DrawerHead } from '../../components/drawer';
import { Empty, Notice } from '../../components/ui';
import { CardsLoading, ProductGrid } from '../../features/catalog/product-card';
import { photos, STOREFRONT } from '../../features/home/content';
import type { Card, Facets } from '../../features/types';
import { useApi } from '../../lib/api';

const sorts = [['new', 'Newest first'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']] as const;
const points = [
  { icon: BadgeCheck, text: '100% genuine' }, { icon: Tag, text: 'Always at or below MRP' }, { icon: Truck, text: 'Sent within 1–2 working days' },
];

function Shop() {
  const params = useSearchParams();
  const router = useRouter();
  const facets = useApi<Facets>('/products/facets').data;
  const { data, error } = useApi<{ products: Card[]; pages: number; total: number }>(`/products?${params}`);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const page = Number(params.get('page') ?? 1);
  const [q, category, brand, featured] = ['q', 'category', 'brand', 'featured'].map((k) => params.get(k) ?? '');
  const sort = params.get('sort') ?? (q ? '' : 'new');
  const title = category || brand || (featured ? 'Trending now' : q ? 'Search results' : 'All products');

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    // A new page starts at the top; a changed filter keeps your place.
    router.push(`/shop?${next}`, { scroll: key === 'page' });
  };
  const options = (key: string, heading: string, all: readonly (readonly [string, string])[], current: string | null) => (
    <fieldset>
      <legend>{heading}</legend>
      <div className="chips">
        {all.map(([value, label]) => (
          <button key={value} type="button" className="chip" aria-pressed={current === value} onClick={() => set(key, current === value ? '' : value)}>{label}</button>
        ))}
      </div>
    </fieldset>
  );
  const same = (list: string[] = []) => list.map((v) => [v, v] as const);
  const active = ([['q', q && `“${q}”`], ['category', category], ['brand', brand], ['featured', featured && 'Trending']] as const).filter(([, label]) => label);
  const count = data ? `${data.total} ${data.total === 1 ? 'product' : 'products'}` : '';

  return (
    <>
      <section className="banner">
        <img src={photos[category!] ?? STOREFRONT} alt="" />
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link> / {title === 'All products' ? 'Shop' : <><Link href="/shop">Shop</Link> / {title}</>}</nav>
        <h1>{title}</h1>
        <ul>{points.map(({ icon: Icon, text }) => <li key={text}><Icon size={20} strokeWidth={1.5} /> {text}</li>)}</ul>
      </section>

      <div className="wrap page">
        <div className="toolbar">
          <button className="toolbar-button" aria-haspopup="dialog" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={16} /> Filter and sort</button>
          <select className="desktop-only" aria-label="Sort products" value={sort} onChange={(e) => set('sort', e.target.value)}>
            {q && <option value="">Best match</option>}
            {sorts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <span role="status">{count}</span>
        </div>
        {active.length > 0 && (
          <p className="row active-filters">
            {active.map(([key, label]) => <button key={key} className="chip" aria-label={`Remove filter ${label}`} onClick={() => set(key, '')}>{label} <X size={14} /></button>)}
            <Link className="underline" href="/shop">Clear all</Link>
          </p>
        )}
        <Notice>{error?.message}</Notice>
        {!data ? !error && <CardsLoading /> : data.products.length === 0 ? (
          <Empty title="Nothing here yet" sub>
            <p className="muted">Try a different search or clear the filters.</p>
            <Link className="button dark" href="/shop">Browse everything</Link>
          </Empty>
        ) : (
          <>
            <ProductGrid products={data.products} />
            {data.pages > 1 && (
              <nav className="row pager" aria-label="Pages">
                <button className="button ghost" disabled={page <= 1} onClick={() => set('page', String(page - 1))}>Previous</button>
                <span>Page {page} of {data.pages}</span>
                <button className="button ghost" disabled={page >= data.pages} onClick={() => set('page', String(page + 1))}>Next</button>
              </nav>
            )}
          </>
        )}
      </div>

      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} side="left" label="Filter and sort">
        <DrawerHead title="Filter and sort" onClose={() => setFiltersOpen(false)} />
        <div className="drawer-body filters">
          {options('sort', 'Sort by', sorts, sort)}
          {options('category', 'Category', same(facets?.categories), category!)}
          {options('brand', 'Brand', same(facets?.brands), brand!)}
        </div>
        <div className="drawer-foot">
          <button className="button dark big" onClick={() => setFiltersOpen(false)}>{count ? `Show ${count}` : 'Show products'}</button>
          {active.length > 0 && <Link className="underline" href="/shop">Clear all</Link>}
        </div>
      </Drawer>
    </>
  );
}

export default function ShopPage() {
  return <Suspense><Shop /></Suspense>;
}
