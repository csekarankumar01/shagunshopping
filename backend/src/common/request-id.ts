import { randomUUID } from 'node:crypto';

/** Reuses the caller's id when it is safe to log, otherwise makes a new one. */
export function requestId(incoming: string | undefined): string {
  return incoming && /^[\w-]{1,64}$/.test(incoming) ? incoming : randomUUID();
}
