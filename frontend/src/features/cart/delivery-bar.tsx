'use client';
import { Truck } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { rupees } from '../../lib/money';
import type { CartView } from '../types';
import { deliveryProgress } from './delivery-progress';

/** Progress towards free delivery, with a small burst of colour each time a goal is reached. */
export function DeliveryBar({ cart }: { cart: CartView }) {
  const { percent, goals, message } = deliveryProgress(cart.itemsTotal, { freeFrom: cart.freeDelivery.online, freeFromCod: cart.freeDelivery.cod });
  const reached = cart.items.length ? goals.filter((g) => g.reached).length : 0;
  const before = useRef(reached);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    if (reached > before.current) setBurst((n) => n + 1);
    before.current = reached;
  }, [reached]);

  if (!cart.items.length) return null;
  return (
    <div className="delivery">
      <p role="status"><Truck size={18} aria-hidden /><span>{message}</span></p>
      <div className="delivery-track" aria-hidden>
        <i style={{ width: `${percent}%` }} />
        {goals.map((g) => (
          <span key={g.label} className={g.reached ? 'goal done' : 'goal'} style={{ left: `${g.position}%` }}><b>{rupees(g.at)}</b><small>{g.label}</small></span>
        ))}
      </div>
      {burst > 0 && (
        <div key={burst} className="burst" aria-hidden>
          {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--n': i } as CSSProperties} />)}
        </div>
      )}
    </div>
  );
}
