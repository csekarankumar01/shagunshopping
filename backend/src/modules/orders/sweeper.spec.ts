import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sweeper } from './sweeper.js';

const MINUTE = 60_000;

describe('background work, sparing the database', () => {
  let pending: boolean;
  let runs: number;
  let sweeper: Sweeper;

  beforeEach(async () => {
    vi.useFakeTimers();
    pending = false;
    runs = 0;
    const orders = { expireDue: async () => void runs++, sendRefunds: async () => {}, hasPending: async () => pending };
    const notifications = { deliver: async () => {}, hasPending: async () => false };
    sweeper = new Sweeper(orders as never, notifications as never, { nodeEnv: 'production' } as never);
    sweeper.onApplicationBootstrap();
    await vi.advanceTimersByTimeAsync(3000);
    runs = 0;
  });
  afterEach(async () => {
    await sweeper.onModuleDestroy();
    vi.useRealTimers();
  });

  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

  it('looks only hourly when nothing is waiting', async () => {
    await pass(59 * MINUTE);
    expect(runs).toBe(0);
    await pass(2 * MINUTE);
    expect(runs).toBe(1);
  });

  it('looks within seconds of a change', async () => {
    sweeper.nudge();
    await pass(3000);
    expect(runs).toBe(1);
  });

  it('is not postponed by a stream of changes', async () => {
    for (let i = 0; i < 5; i++) {
      sweeper.nudge();
      await pass(1000);
    }
    expect(runs).toBe(1);
  });

  it('keeps looking every few seconds while work waits', async () => {
    pending = true;
    sweeper.nudge();
    await pass(MINUTE);
    expect(runs).toBe(20);
  });

  it('slows down for work stuck long after the last change', async () => {
    pending = true;
    sweeper.nudge();
    await pass(41 * MINUTE);
    runs = 0;
    await pass(30 * MINUTE);
    expect(runs).toBe(2);
  });
});
