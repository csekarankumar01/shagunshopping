import { rupees } from '../../lib/money';

/** How close a bag is to free delivery. Cash on delivery usually needs a larger bag than paying online. */
export function deliveryProgress(itemsTotal: number, limits: { freeFrom: number; freeFromCod: number }) {
  const { freeFrom, freeFromCod } = limits;
  const end = Math.max(freeFrom, freeFromCod);
  const along = (amount: number) => (end ? Math.min(100, (amount / end) * 100) : 100);
  const goal = (label: string, at: number) => ({ label, at, position: along(at), reached: itemsTotal >= at });
  const goals = [goal('Online', freeFrom), goal('Cash', freeFromCod)];
  const [online, cod] = goals;
  const message = online!.reached && cod!.reached ? 'Free delivery unlocked'
    : online!.reached ? `Free delivery unlocked when you pay online. Add ${rupees(freeFromCod - itemsTotal)} more for free cash on delivery`
    : `Add ${rupees(freeFrom - itemsTotal)} more for free delivery when you pay online`;
  return { percent: along(itemsTotal), goals, message };
}
