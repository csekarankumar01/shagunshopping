import { describe, expect, it } from 'vitest';
import { parseCart, withLine } from './guest-cart';

describe('guest cart', () => {
  it('adds, changes and removes a line', () => {
    const one = withLine([], 'a', 1);
    expect(withLine(one, 'a', 3)).toEqual([{ variantId: 'a', qty: 3 }]);
    expect(withLine(one, 'a', 0)).toEqual([]);
  });
  it('never holds more than ten of one item', () => expect(withLine([], 'a', 40)[0]?.qty).toBe(10));
  it('ignores a damaged saved value', () => {
    expect(parseCart('not json')).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
  });
  it('keeps only lines the server will accept', () => {
    const id = '3f2b8c1a-9d4e-4f6a-8b2c-1a2b3c4d5e6f';
    const saved = [{ variantId: 'nonsense', qty: 1 }, { variantId: id, qty: 99 }, { variantId: id, qty: 1.5 }, null];
    expect(parseCart(JSON.stringify(saved))).toEqual([{ variantId: id, qty: 10 }]);
  });
});
