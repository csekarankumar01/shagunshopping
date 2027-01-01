export type CartLine = { variantId: string; qty: number };
const KEY = 'shagun-cart';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** As many as the server takes. */
const MAX_LINES = 50;

export function withLine(lines: CartLine[], variantId: string, qty: number): CartLine[] {
  const rest = lines.filter((l) => l.variantId !== variantId);
  if (qty <= 0) return rest;
  const line = { variantId, qty: Math.min(qty, 10) };
  return rest.length === lines.length ? [...lines, line] : lines.map((l) => (l.variantId === variantId ? line : l));
}

export function parseCart(raw: string | null): CartLine[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(value)) return [];
    // The server refuses the whole cart over one bad line, so anything it would not accept is dropped here.
    return value
      .filter((l) => UUID.test(l?.variantId) && Number.isInteger(l.qty) && l.qty > 0)
      .map((l) => ({ variantId: l.variantId as string, qty: Math.min(l.qty as number, 10) }))
      .slice(-MAX_LINES);
  } catch {
    return [];
  }
}

export const readGuestCart = () => parseCart(localStorage.getItem(KEY));
export const writeGuestCart = (lines: CartLine[]) => localStorage.setItem(KEY, JSON.stringify(lines));
