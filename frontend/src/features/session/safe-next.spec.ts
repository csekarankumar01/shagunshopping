import { describe, expect, it } from 'vitest';
import { safeNext } from './safe-next';

describe('safeNext', () => {
  it('keeps a page on this website', () => expect(safeNext('/orders/1?a=b')).toBe('/orders/1?a=b'));
  it.each([null, 'https://evil.com', '//evil.com', '/\\evil.com', '/\t/evil.com', 'javascript:alert(1)', '/.//evil.com'])(
    'sends %j home', (bad) => expect(safeNext(bad)).toBe('/'));
});
