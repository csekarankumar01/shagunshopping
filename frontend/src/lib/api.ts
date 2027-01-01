'use client';
import { useCallback, useEffect, useState } from 'react';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/** Sent when the server no longer recognises a session the page thought it had. */
export const SIGNED_OUT = 'shagun:signed-out';

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  const reply = await fetch(`/api/v1${path}`, {
    method,
    headers: body && !form ? { 'content-type': 'application/json' } : undefined,
    body: form ? body : body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  }).catch(() => {
    throw new ApiError(0, 'Could not reach the shop. Check your connection and try again.');
  });
  const data = await reply.json().catch(() => null);
  if (!reply.ok) {
    // Not for /auth: there 401 means a wrong password.
    if (reply.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event(SIGNED_OUT));
    const message = [data?.message ?? 'Something went wrong. Please try again.'].flat().join('. ');
    throw new ApiError(reply.status, message.replace(/(^|\. )[\w.]+: /g, '$1'));
  }
  return data as T;
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong');

/** Loads `path` whenever it changes; pass null to wait. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: ApiError }>({ path: null });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!path) return;
    let current = true;
    api<T>(path).then(
      (data) => current && setState({ path, data }),
      (error: ApiError) => current && setState({ path, error }),
    );
    return () => void (current = false);
  }, [path, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const fresh = state.path === path;
  return { data: fresh ? state.data : undefined, error: fresh ? state.error : undefined, reload };
}
