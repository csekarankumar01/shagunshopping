'use client';
import { useState, type FormEvent } from 'react';
import { Loading, Notice } from '../../../components/ui';
import { api, errorText, useApi } from '../../../lib/api';

type Row = { variantId: string; name: string; label: string; barcode: string | null; onHand: number; held: number; available: number };

export default function Stock() {
  const [query, setQuery] = useState('');
  const { data, error, reload } = useApi<Row[]>(`/owner/stock${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  const [problem, setProblem] = useState('');

  async function adjust(event: FormEvent<HTMLFormElement>, row: Row) {
    event.preventDefault();
    const form = event.currentTarget;
    const delta = Number(new FormData(form).get('delta'));
    if (!delta) return;
    try {
      await api('/owner/stock/adjust', 'POST', { variantId: row.variantId, delta, note: delta > 0 ? 'Stock received' : 'Stock removed' });
      form.reset();
      setProblem('');
      reload();
    } catch (e) {
      setProblem(errorText(e));
    }
  }

  return (
    <div className="stack">
      <h1>Stock</h1>
      <label className="field narrow">
        Find by name or barcode
        <input value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <Notice>{error?.message ?? problem}</Notice>
      {!data && !error && <Loading />}
      <ul className="lines">
        {data?.map((r) => (
          <li key={r.variantId}>
            <div>{r.name} <span className="muted">{r.label}{r.barcode && `, ${r.barcode}`}</span></div>
            <span><b>{r.onHand}</b> on the shelf{r.held > 0 && `, ${r.held} held`}</span>
            <form className="row" onSubmit={(e) => adjust(e, r)}>
              <input name="delta" type="number" placeholder="+10 or -2" aria-label={`Change stock of ${r.name} ${r.label}`} />
              <button className="button small">Update</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
