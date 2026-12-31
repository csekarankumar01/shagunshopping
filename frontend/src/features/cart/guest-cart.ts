export type CartLine = { variantId: string; qty: number };
const KEY = 'shagun-cart';

export function withLine(lines: CartLine[], variantId: string, qty: number): CartLine[] {
  const rest = lines.filter((l) => l.variantId !== variantId);
  if (qty <= 0) return rest;
  const line = { variantId, qty: Math.min(qty, 10) };
  return rest.length === lines.length ? [...lines, line] : lines.map((l) => (l.variantId === variantId ? line : l));
}

export function parseCart(raw: string | null): CartLine[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value) ? value.filter((l) => typeof l?.variantId === 'string' && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export const readGuestCart = () => parseCart(localStorage.getItem(KEY));
export const writeGuestCart = (lines: CartLine[]) => localStorage.setItem(KEY, JSON.stringify(lines));
