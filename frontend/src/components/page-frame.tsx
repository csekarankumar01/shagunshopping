'use client';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

const wide = ['/', '/shop', '/signin'];

/** Pages sit in the centred column, except those whose pictures run edge to edge. */
export function PageFrame({ children }: { children: ReactNode }) {
  return wide.includes(usePathname()) ? children : <div className="wrap page">{children}</div>;
}
