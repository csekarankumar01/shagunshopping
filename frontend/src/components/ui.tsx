'use client';
import Link from 'next/link';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { discount, rupees } from '../lib/money';
import { useStore } from '../features/session/store';

export function Price({ price, mrp }: { price: number; mrp: number }) {
  const off = discount(price, mrp);
  return (
    <span className="price">
      <strong>{rupees(price)}</strong>
      {off > 0 && (
        <>
          <s aria-label={`MRP ${rupees(mrp)}`}>{rupees(mrp)}</s>
          <em>{off}% off</em>
        </>
      )}
    </span>
  );
}

export function Field({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      {label}
      <input required {...input} />
    </label>
  );
}

export const Notice = ({ children, tone = 'bad' }: { children: ReactNode; tone?: 'bad' | 'good' }) =>
  children ? <p className={`notice ${tone}`} role="alert">{children}</p> : null;

export const Loading = () => <p className="muted pad">Loading…</p>;

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <h1>{title}</h1>
      {children}
    </div>
  );
}

/** Shows its children only to the right person, and says what to do otherwise. */
export function Require({ owner = false, children }: { owner?: boolean; children: ReactNode }) {
  const { ready, user } = useStore();
  if (!ready) return <Loading />;
  if (!user) {
    const next = typeof location === 'undefined' ? '/' : location.pathname;
    return (
      <Empty title="Please sign in">
        <Link className="button" href={`/signin?next=${encodeURIComponent(next)}`}>Sign in</Link>
      </Empty>
    );
  }
  if (owner && user.role !== 'owner') return <Empty title="This page is for the shop owner" />;
  return children;
}
