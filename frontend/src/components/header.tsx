'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '../features/session/store';

export function Header() {
  const { user, cart } = useStore();
  const router = useRouter();
  const count = cart?.items.reduce((n, i) => n + i.qty, 0) ?? 0;
  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href="/" className="logo">Shagun<span>Shopping</span></Link>
        <form
          role="search"
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = new FormData(e.currentTarget).get('q');
            router.push(`/shop?q=${encodeURIComponent(String(q))}`);
          }}
        >
          <input name="q" type="search" placeholder="Search lipstick, sunscreen…" aria-label="Search products" />
        </form>
        <nav aria-label="Main">
          <Link href="/shop">Shop</Link>
          {user?.role === 'owner' && <Link href="/owner">Owner</Link>}
          {user ? <Link href="/account">Account</Link> : <Link href="/signin">Sign in</Link>}
          <Link href="/cart" className="cart-link">Cart <b>{count}</b></Link>
        </nav>
      </div>
    </header>
  );
}
