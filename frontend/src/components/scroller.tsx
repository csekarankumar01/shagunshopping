'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** A row that scrolls sideways by touch, trackpad, keyboard or its arrows. */
export function Scroller({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  useEffect(() => {
    const el = row.current!;
    const look = () => setEnds({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    look();
    el.addEventListener('scroll', look, { passive: true });
    const size = new ResizeObserver(look);
    size.observe(el);
    return () => { el.removeEventListener('scroll', look); size.disconnect(); };
  }, []);
  const move = (way: 1 | -1) => row.current!.scrollBy({
    left: way * row.current!.clientWidth * 0.8,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
  return (
    <div className="scroller">
      <div ref={row} className={`scroller-row ${className ?? ''}`} role="group" aria-label={label}>{children}</div>
      <button type="button" className="arrow prev" aria-label={`Previous in ${label}`} disabled={ends.start} onClick={() => move(-1)}><ChevronLeft size={20} /></button>
      <button type="button" className="arrow next" aria-label={`Next in ${label}`} disabled={ends.end} onClick={() => move(1)}><ChevronRight size={20} /></button>
    </div>
  );
}
