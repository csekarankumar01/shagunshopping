'use client';
import type { Address } from '@shagun/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Notice, Require } from '../../components/ui';
import { AddressFields } from '../../features/orders/address-form';
import { useStore } from '../../features/session/store';
import { api, errorText, useApi } from '../../lib/api';

function Account() {
  const { user, signOut } = useStore();
  const router = useRouter();
  const { data, reload } = useApi<(Address & { id: string })[]>('/addresses');
  const [error, setError] = useState('');

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      await api('/addresses', 'POST', Object.fromEntries(new FormData(form)));
      form.reset();
      setError('');
      reload();
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <div className="stack">
      <h1>Hello, {user!.name}</h1>
      <p>{user!.email}</p>
      <p className="row">
        <Link className="button dark" href="/orders">Your orders</Link>
        <button className="button ghost" onClick={() => signOut().then(() => router.push('/'))}>Sign out</button>
      </p>
      <h2>Saved addresses</h2>
      {data?.length === 0 && <p className="muted">None yet. Add one to check out faster.</p>}
      <ul className="lines">
        {data?.map((a) => (
          <li key={a.id}>
            <div><b>{a.fullName}</b><p className="muted">{a.line1}, {a.city} {a.pincode}</p></div>
            <button className="link" onClick={() => api(`/addresses/${a.id}`, 'DELETE').then(reload)}>Remove</button>
          </li>
        ))}
      </ul>
      <details>
        <summary>Add an address</summary>
        <form className="stack narrow" onSubmit={add}>
          <AddressFields />
          <Notice>{error}</Notice>
          <button className="button dark">Save address</button>
        </form>
      </details>
    </div>
  );
}

export default function AccountPage() {
  return <Require><Account /></Require>;
}
