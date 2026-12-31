'use client';
import { ChevronDown, Menu, Package, Search, Shield, ShoppingBag, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { photos } from '../features/home/content';
import { useStore } from '../features/session/store';
import { SHOP_NAME } from '../features/shop/shop-info';
import type { Facets } from '../features/types';
import { useApi } from '../lib/api';
import { Drawer, DrawerHead } from './drawer';
import { SearchOverlay } from './search-overlay';

const shopLink = (key: string, value: string) => `/shop?${key}=${encodeURIComponent(value)}`;

export function Header() {
  const { user, cart, signOut, openCart } = useStore();
  const router = useRouter();
  const path = usePathname();
  const facets = useApi<Facets>('/products/facets').data;
  const [open, setOpen] = useState<'menu' | 'search' | 'shop' | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const count = cart?.items.reduce((n, i) => n + i.qty, 0) ?? 0;
  const close = () => setOpen(null);
  const leave = () => signOut().then(() => { close(); router.push('/'); });

  useEffect(() => {
    const look = () => setScrolled(scrollY > 60);
    look();
    addEventListener('scroll', look, { passive: true });
    return () => removeEventListener('scroll', look);
  }, []);

  const clear = path === '/' && !scrolled && open !== 'shop';
  return (
    <header className={clear ? 'header clear' : 'header'}>
      <div className="header-row">
        <button className="icon phone-only" aria-label="Menu" aria-haspopup="dialog" onClick={() => setOpen('menu')}><Menu size={24} /></button>
        <nav className="main-nav" aria-label="Main">
          <div
            onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen('shop')}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen((now) => (now === 'shop' ? null : now))}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && open === 'shop' && close()}
            onKeyDown={(e) => {
              if (e.key !== 'Escape' || open !== 'shop') return;
              e.currentTarget.querySelector('button')?.focus();
              close();
            }}
          >
            {/* With a mouse, hovering has already opened it, so only keys and touch switch it. */}
            <button
              className="nav-link" aria-expanded={open === 'shop'} aria-controls="shop-menu"
              onPointerDown={(e) => e.pointerType === 'mouse' && e.preventDefault()}
              onClick={(e) => setOpen(open === 'shop' && (e.detail === 0 || (e.nativeEvent as PointerEvent).pointerType !== 'mouse') ? null : 'shop')}
            >
              Shop <ChevronDown size={14} />
            </button>
            <div id="shop-menu" className="mega" hidden={open !== 'shop'}>
              <div>
                <p>Shop</p>
                <Link href="/shop" onClick={close}>All products</Link>
                <Link href="/shop?featured=true" onClick={close}>Trending now</Link>
                <Link href="/shop?sort=price_asc" onClick={close}>Lowest price first</Link>
              </div>
              <div><p>Category</p>{facets?.categories.map((c) => <Link key={c} href={shopLink('category', c)} onClick={close}>{c}</Link>)}</div>
              <div><p>Brand</p>{facets?.brands.map((b) => <Link key={b} href={shopLink('brand', b)} onClick={close}>{b}</Link>)}</div>
              {(['Skincare', 'Haircare'] as const).map((c) => (
                <Link key={c} className="mega-photo" href={shopLink('category', c)} onClick={close}><img src={photos[c]} alt="" loading="lazy" /><b>{c}</b></Link>
              ))}
            </div>
          </div>
          <Link className="nav-link" href="/shop?featured=true">Trending</Link>
          <Link className="nav-link" href="/about">Our story</Link>
        </nav>

        <Link href="/" className="logo" aria-label={SHOP_NAME}>Shagun<small>Shopping</small></Link>

        <div className="header-tools">
          <button className="search-box" aria-label="Search" aria-haspopup="dialog" onClick={() => setOpen('search')}><span>Search…</span><Search size={20} /></button>
          {user?.role === 'owner' && <Link href="/owner" className="icon desktop-only" aria-label="Owner panel" title="Owner panel"><Shield size={22} /></Link>}
          {user && <Link href="/orders" className="icon desktop-only" aria-label="My orders" title="My orders"><Package size={22} /></Link>}
          <Link href={user ? '/account' : '/signin'} className="icon desktop-only" aria-label={user ? 'My account' : 'Log in'} title={user ? 'My account' : 'Log in'}><UserRound size={22} /></Link>
          <button className="icon" aria-haspopup="dialog" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`} onClick={openCart}>
            <ShoppingBag size={22} />
            {/* A new key replays the small bounce whenever the count changes. */}
            <b key={count}>{count}</b>
          </button>
        </div>
      </div>

      <Drawer open={open === 'menu'} onClose={close} side="left" label="Menu">
        <DrawerHead title={user ? `Hello, ${user.name.split(' ')[0]}` : 'Menu'} onClose={close} />
        <nav className="menu" aria-label="Menu" onClick={(e) => (e.target as Element).closest('a') && close()}>
          <Link href="/shop">Shop all</Link>
          <Link href="/shop?featured=true">Trending</Link>
          <details><summary>Categories</summary>{facets?.categories.map((c) => <Link key={c} href={shopLink('category', c)}>{c}</Link>)}</details>
          <details><summary>Brands</summary>{facets?.brands.map((b) => <Link key={b} href={shopLink('brand', b)}>{b}</Link>)}</details>
          <Link href="/about">Our story</Link>
          {user ? (
            <>
              {user.role === 'owner' && <Link href="/owner">Owner panel</Link>}
              <Link href="/orders">My orders</Link>
              <Link href="/account">My account</Link>
              <button onClick={leave}>Log out</button>
            </>
          ) : <Link href="/signin">Log in</Link>}
        </nav>
      </Drawer>
      <SearchOverlay open={open === 'search'} onClose={close} facets={facets} />
    </header>
  );
}
