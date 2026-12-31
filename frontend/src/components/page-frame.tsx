'use client';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Every page sits in the centred column, except the home page, whose banners run edge to edge. */
export function PageFrame({ children }: { children: ReactNode }) {
  return usePathname() === '/' ? children : <div className="wrap page">{children}</div>;
}
