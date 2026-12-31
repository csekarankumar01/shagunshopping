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
});
