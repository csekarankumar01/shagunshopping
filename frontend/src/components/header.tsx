'use client';
import { LogOut, Menu, Package, Search, Shield, ShoppingBag, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useStore } from '../features/session/store';
import { SHOP_NAME } from '../features/shop/shop-info';

export function Header() {
  const { user, cart, signOut } = useStore();
  const router = useRouter();
  const path = usePathname();
  // Remembering where the menu was opened closes it on any navigation.
  const [menuOn, setMenuOn] = useState<string | null>(null);
  const open = menuOn === path;
  const count = cart?.items.reduce((n, i) => n + i.qty, 0) ?? 0;
  const leave = () => signOut().then(() => router.push('/'));

  const search = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get('q')).trim();
    setMenuOn(null);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };
  const searchBox = (
    <form role="search" className="search" onSubmit={search}>
      <Search size={16} aria-hidden />
      <input name="q" placeholder="Search products or brands" aria-label="Search products or brands" />
    </form>
  );
  const bag = (
    <Link href="/cart" className="icon" aria-label={`Cart, ${count} items`}>
      <ShoppingBag size={20} />
      {count > 0 && <b>{count}</b>}
    </Link>
  );

  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href="/" className="logo">{SHOP_NAME}<span>.</span></Link>
        {searchBox}
        <nav className="desktop-nav" aria-label="Main">
          <Link href="/about" className="nav-text">Our story</Link>
          <Link href="/shop" className="nav-text">Shop all</Link>
          {user?.role === 'owner' && <Link href="/owner" className="icon" aria-label="Owner panel" title="Owner panel"><Shield size={20} /></Link>}
          {user && <Link href="/orders" className="icon" aria-label="My orders" title="My orders"><Package size={20} /></Link>}
          {user && <Link href="/account" className="icon" aria-label="My account" title="My account"><UserRound size={20} /></Link>}
          {bag}
          {user ? (
            <>
              <span className="who">{user.name.split(' ')[0]}</span>
              <button className="icon" onClick={leave} aria-label="Log out" title="Log out"><LogOut size={18} /></button>
            </>
          ) : <Link href="/signin" className="button small">Log in</Link>}
        </nav>
        <div className="phone-nav">
          {bag}
          <button className="icon" aria-label="Menu" aria-expanded={open} onClick={() => setMenuOn(open ? null : path)}>
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="menu">
          {searchBox}
          <Link href="/about">Our story</Link>
          <Link href="/shop">Shop all</Link>
          {user ? (
            <>
              {user.role === 'owner' && <Link href="/owner">Owner panel</Link>}
              <Link href="/orders">My orders</Link>
              <Link href="/account">My account</Link>
              <button className="link" onClick={leave}>Log out</button>
            </>
          ) : <Link href="/signin">Log in</Link>}
        </div>
      )}
    </header>
  );
}
