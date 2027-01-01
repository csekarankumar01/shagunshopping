import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { savePhoto } from './photo-store.js';

const data = Buffer.from('picture');
const cloud = { cloudinary: { cloud: 'shop', key: 'k', secret: 's' }, uploadDir: '/nowhere' };

describe('savePhoto', () => {
  it('keeps photos on disk without Cloudinary', async () => {
    const uploadDir = await mkdtemp(join(tmpdir(), 'photos-'));
    const url = await savePhoto({ cloudinary: null, uploadDir }, data, 'png');
    expect(url).toMatch(/^\/api\/v1\/uploads\/[0-9a-f-]{36}\.png$/);
    expect(await readFile(join(uploadDir, url.split('/').pop()!))).toEqual(data);
  });

  it('sends a signed upload to Cloudinary and returns its address', async () => {
    const send = vi.fn(async (_url: string, _init: { body: FormData }) =>
      Response.json({ secure_url: 'https://res.cloudinary.com/shop/image/upload/v1/shagun/a.png' }));
    expect(await savePhoto(cloud, data, 'png', send as unknown as typeof fetch)).toContain('res.cloudinary.com/shop/');
    const [url, init] = send.mock.calls[0]!;
    expect(url).toBe('https://api.cloudinary.com/v1_1/shop/image/upload');
    const { createHash } = await import('node:crypto');
    const signature = createHash('sha1').update(`folder=shagun&timestamp=${init.body.get('timestamp')}s`).digest('hex');
    expect(init.body.get('signature')).toBe(signature);
    expect(init.body.get('api_key')).toBe('k');
    expect([...init.body.values()]).not.toContain('s');
  });

  it('says so when Cloudinary refuses', async () => {
    const send = async () => new Response('no', { status: 401 });
    await expect(savePhoto(cloud, data, 'png', send as typeof fetch)).rejects.toThrow('photo');
  });
});
