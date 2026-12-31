'use client';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Card, Facets } from '../features/types';
import { useApi } from '../lib/api';
import { Drawer, DrawerHead } from './drawer';
import { Photo } from './photo';
import { Price } from './ui';

type Results = { products: Card[]; total: number };

export function SearchOverlay({ open, onClose, facets }: { open: boolean; onClose(): void; facets?: Facets }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const { data, error } = useApi<Results>(open && query ? `/products?q=${encodeURIComponent(query)}` : null);

  useEffect(() => {
    if (open) input.current?.select();
  }, [open]);
  // Wait for a pause in typing before asking.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 200);
    return () => clearTimeout(timer);
  }, [text]);

  const all = `/shop?q=${encodeURIComponent(text.trim())}`;
  return (
    <Drawer open={open} onClose={onClose} side="top" label="Search">
      <DrawerHead title="Search the shop" onClose={onClose} />
      <form role="search" className="search-form" onSubmit={(e) => { e.preventDefault(); onClose(); router.push(text.trim() ? all : '/shop'); }}>
        {/* Not type="search": there, the first Escape only empties the box. */}
        <input ref={input} enterKeyHint="search" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search products or brands" aria-label="Search products or brands" />
        <button aria-label="Search"><Search size={20} /></button>
      </form>
      <div className="search-results">
        <p className="muted" role="status">
          {error?.message ?? (!query ? 'Browse by category' : !data ? 'Searching…' : data.total === 0 ? `Nothing found for “${query}”` : `${data.total} found`)}
        </p>
        {!query || data?.total === 0 ? (
          <div className="chips">
            {facets?.categories.map((c) => <Link key={c} className="chip" href={`/shop?category=${encodeURIComponent(c)}`} onClick={onClose}>{c}</Link>)}
          </div>
        ) : (
          <>
            <ul>
              {data?.products.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link href={`/product/${p.slug}`} onClick={onClose}>
                    <Photo src={p.image} width={300} name={p.brand} />
                    <span><small>{p.brand}</small>{p.name}<Price price={p.price} mrp={p.mrp} /></span>
                  </Link>
                </li>
              ))}
            </ul>
            {data && data.total > 6 && <Link className="button ghost" href={all} onClick={onClose}>See all {data.total} results</Link>}
          </>
        )}
      </div>
    </Drawer>
  );
}
