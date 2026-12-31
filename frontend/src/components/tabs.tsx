'use client';
import { useId, useRef, useState, type ReactNode } from 'react';

/** Tabbed text. Arrow keys move between the tabs. */
export function Tabs({ label, tabs }: { label: string; tabs: { title: string; body: ReactNode }[] }) {
  const id = useId();
  const [at, setAt] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const go = (to: number) => {
    const next = (to + tabs.length) % tabs.length;
    setAt(next);
    (list.current!.children[next] as HTMLElement).focus();
  };
  return (
    <div className="info">
      <div
        ref={list} role="tablist" aria-label={label}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1); }}
      >
        {tabs.map((t, i) => (
          <button key={t.title} type="button" role="tab" id={`${id}-t${i}`} aria-controls={`${id}-p`} aria-selected={i === at} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>{t.title}</button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${at}`}>{tabs[at]?.body}</div>
    </div>
  );
}
