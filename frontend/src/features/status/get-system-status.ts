import { healthSchema } from '@shagun/shared';

export type SystemStatus = 'online' | 'degraded' | 'offline';

export async function getSystemStatus(apiUrl: string, fetcher: typeof fetch = fetch): Promise<SystemStatus> {
  try {
    const reply = await fetcher(`${apiUrl}/api/v1/health`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    return healthSchema.parse(await reply.json()).status === 'ok' ? 'online' : 'degraded';
  } catch {
    return 'offline';
  }
}
