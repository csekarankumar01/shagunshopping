'use client';
import { Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { discount, rupees } from '../lib/money';
import { useStore } from '../features/session/store';

export function Price({ price, mrp, large }: { price: number; mrp: number; large?: boolean }) {
  const off = discount(price, mrp);
  return (
    <span className={large ? 'price large' : 'price'}>
      {off > 0 && <s aria-label={`MRP ${rupees(mrp)}`}>{rupees(mrp)}</s>}
      <strong className={off > 0 ? 'sale' : undefined}>{rupees(price)}</strong>
      {large && off > 0 && <em className="save">Save {off}%</em>}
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

export function PasswordField({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  return (
    <div className="password">
      <Field label={label} {...input} type={shown ? 'text' : 'password'} />
      <button type="button" aria-label={shown ? 'Hide characters' : 'Show characters'} aria-pressed={shown} onClick={() => setShown(!shown)}>
        {shown ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

export const Notice = ({ children, tone = 'bad' }: { children: ReactNode; tone?: 'bad' | 'good' }) =>
  children ? <p className={`notice ${tone}`} role="alert">{children}</p> : null;

export const Loading = () => <p className="muted pad">Loading…</p>;

/** `sub` when the page already has its main heading. */
export function Empty({ title, sub, children }: { title: string; sub?: boolean; children?: ReactNode }) {
  const Title = sub ? 'h2' : 'h1';
  return (
    <div className="empty">
      <Title>{title}</Title>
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
        <Link className="button dark" href={`/signin?next=${encodeURIComponent(next)}`}>Sign in</Link>
      </Empty>
    );
  }
  if (owner && user.role !== 'owner') return <Empty title="This page is for the shop owner" />;
  return children;
}
