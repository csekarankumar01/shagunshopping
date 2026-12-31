import { describe, expect, it } from 'vitest';
import { getSystemStatus } from './get-system-status';

const replies = (body: string, status = 200) => async () => new Response(body, { status });
const status = (fetcher: typeof fetch) => getSystemStatus('http://api.test', fetcher);

describe('getSystemStatus', () => {
  it('is online for a healthy reply', async () =>
    expect(await status(replies('{"status":"ok","database":"up"}'))).toBe('online'));

  it('is degraded when the database is down', async () =>
    expect(await status(replies('{"status":"error","database":"down"}', 503))).toBe('degraded'));

  it('is offline when the API cannot be reached', async () =>
    expect(await status(async () => Promise.reject(new Error('refused')))).toBe('offline'));

  it('is offline when the reply is not from the API', async () =>
    expect(await status(replies('<html>Bad gateway</html>', 502))).toBe('offline'));
});
