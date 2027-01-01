import { Minus, Plus, Trash2 } from 'lucide-react';

type Props = { qty: number; max: number; name: string; onChange(qty: number): void; min?: number };

/** − count +. With `min` 0 the last step removes the item, shown as a bin. */
export const Quantity = ({ qty, max, name, onChange, min = 0 }: Props) => (
  <div className="qty">
    <button type="button" aria-label={`One less ${name}`} disabled={qty <= min} onClick={() => onChange(qty - 1)}>
      {qty === 1 && min === 0 ? <Trash2 size={16} /> : <Minus size={16} />}
    </button>
    <span>{qty}</span>
    <button type="button" aria-label={`One more ${name}`} disabled={qty >= max} onClick={() => onChange(qty + 1)}>
      <Plus size={16} />
    </button>
  </div>
);
