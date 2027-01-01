import { describe, expect, it } from 'vitest';
import { healthSchema } from './health.js';

describe('healthSchema', () => {
  it('accepts a healthy reply', () =>
    expect(healthSchema.parse({ status: 'ok', database: 'up' })).toEqual({ status: 'ok', database: 'up' }));

  it('rejects an unknown state', () =>
    expect(healthSchema.safeParse({ status: 'ok', database: 'maybe' }).success).toBe(false));
});
