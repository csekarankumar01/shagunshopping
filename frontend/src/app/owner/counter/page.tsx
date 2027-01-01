'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Notice } from '../../../components/ui';
import { api, errorText, useApi } from '../../../lib/api';
import { rupees } from '../../../lib/money';

type Item = { variantId: string; name: string; label: string; price: number; available: number; barcode: string | null };
type Sale = { id: string; number: number; total: number; paymentMode: string; items: { id: string; name: string; qty: number }[] };

export default function Counter() {
  const [query, setQuery] = useState('');
  const [bill, setBill] = useState<(Item & { qty: number | '' })[]>([]);
  const [mode, setMode] = useState('cash');
  const [message, setMessage] = useState<{ text: string; tone: 'good' | 'bad' } | null>(null);
  const [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID());
  const found = useApi<Item[]>(query ? `/owner/stock?q=${encodeURIComponent(query)}` : null).data;
  const sales = useApi<Sale[]>('/owner/counter-sales');
  const total = bill.reduce((sum, i) => sum + i.price * Number(i.qty), 0);

  const add = (item: Item) => {
    setBill((b) => b.some((l) => l.variantId === item.variantId)
      ? b.map((l) => (l.variantId === item.variantId ? { ...l, qty: Number(l.qty) + 1 } : l))
      : [...b, { ...item, qty: 1 }]);
    setMessage(null);
  };

  // A changed bill is a new sale; only an unchanged retry may reuse the key.
  useEffect(() => {
    key.current = crypto.randomUUID();
  }, [bill, mode]);

  // A barcode scanner types the number and presses Enter.
  async function scan(event: FormEvent) {
    event.preventDefault();
    const typed = query.trim();
    if (!typed) return;
    try {
      const list = await api<Item[]>(`/owner/stock?q=${encodeURIComponent(typed)}`);
      const exact = list.find((i) => i.barcode === typed) ?? (list.length === 1 ? list[0] : undefined);
      if (!exact) return;
      if (exact.available < 1) return setMessage({ text: `${exact.name} has no free stock`, tone: 'bad' });
      add(exact);
      // Keep whatever was scanned while this one was being looked up.
      setQuery((now) => (now.trim() === typed ? '' : now));
    } catch (e) {
      setMessage({ text: errorText(e), tone: 'bad' });
    }
  }

  async function sell() {
    setBusy(true);
    try {
      const sale = await api<Sale>('/owner/counter-sales', 'POST', {
        items: bill.map((l) => ({ variantId: l.variantId, qty: Number(l.qty) })), paymentMode: mode, idempotencyKey: key.current,
      });
      setBill([]);
      setMessage({ text: `Bill #${sale.number} saved: ${rupees(sale.total)}`, tone: 'good' });
      sales.reload();
    } catch (e) {
      setMessage({ text: errorText(e), tone: 'bad' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="split wide">
      <div className="stack">
        <h1>Counter bill</h1>
        <form onSubmit={scan}>
          <label className="field">
            Scan a barcode or type a name
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </form>
        <ul className="lines">
          {found?.slice(0, 8).map((i) => (
            <li key={i.variantId}>
              <div>{i.name} <span className="muted">{i.label}, {i.available} free</span></div>
              <b>{rupees(i.price)}</b>
              <button className="button small" disabled={i.available < 1} onClick={() => add(i)}>Add</button>
            </li>
          ))}
        </ul>
        <h2>Recent bills</h2>
        <ul className="lines">
          {sales.data?.slice(0, 8).map((s) => (
            <li key={s.id}>
              <div>#{s.number} <span className="muted">{s.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</span></div>
              <b>{rupees(s.total)}</b>
            </li>
          ))}
        </ul>
      </div>
      <div className="bill">
        <h2>This bill</h2>
        {bill.length === 0 && <p className="muted">Nothing added yet.</p>}
        <ul className="lines">
          {bill.map((l) => (
            <li key={l.variantId}>
              <div>{l.name} <span className="muted">{l.label}</span></div>
              <input
                type="number" min={1} max={100} value={l.qty} aria-label={`Quantity of ${l.name}`}
                onChange={(e) => {
                  const qty = e.target.value === '' ? ('' as const) : Math.min(100, Math.floor(Number(e.target.value)));
                  setBill((b) => b.map((x) => (x.variantId === l.variantId ? { ...x, qty } : x)));
                }}
              />
              <b>{rupees(l.price * Number(l.qty))}</b>
              <button className="link" onClick={() => setBill((b) => b.filter((x) => x.variantId !== l.variantId))}>Remove</button>
            </li>
          ))}
        </ul>
        <label className="field">
          Paid by
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option>
          </select>
        </label>
        <p className="total">Total {rupees(total)}</p>
        <Notice tone={message?.tone}>{message?.text}</Notice>
        <button className="button dark" disabled={!bill.length || busy || bill.some((l) => !l.qty)} onClick={sell}>Complete sale</button>
      </div>
    </div>
  );
}
