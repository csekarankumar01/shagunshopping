'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Require } from '../../components/ui';

const tabs = [['/owner', 'Today'], ['/owner/counter', 'Counter bill'], ['/owner/orders', 'Orders'], ['/owner/products', 'Products'], ['/owner/stock', 'Stock']] as const;

export default function OwnerLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <Require owner>
      <nav className="tabs no-print" aria-label="Owner">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} aria-current={(href === '/owner' ? path === href : path.startsWith(href)) ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>
      {children}
    </Require>
  );
}
