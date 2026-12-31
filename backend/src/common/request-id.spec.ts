import { describe, expect, it } from 'vitest';
import { requestId } from './request-id.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('requestId', () => {
  it('keeps a well-formed id', () => expect(requestId('abc-123')).toBe('abc-123'));

  it.each([undefined, 'a'.repeat(65), 'a b'])('replaces %s', (bad) => expect(requestId(bad)).toMatch(uuid));
});
