'use client';
import { House, Search, ShoppingBag, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '../features/session/store';

/** The tab bar phones get on the live shop. */
export function BottomNav() {
  const { user } = useStore();
  const path = usePathname();
  const tabs = [
    ['/', 'Home', House], ['/shop', 'Shop', Search], ['/cart', 'Cart', ShoppingBag],
    [user ? '/account' : '/signin', 'Profile', UserRound],
  ] as const;
  return (
    <nav className="bottom-nav" aria-label="Quick links">
      {tabs.map(([href, label, Icon]) => (
        <Link key={label} href={href} aria-current={path === href ? 'page' : undefined}>
          <Icon size={22} strokeWidth={2.5} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
