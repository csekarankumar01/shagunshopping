import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ServiceUnavailableException } from '@nestjs/common';
import type { AppConfig } from '../../config/load-config.js';

type Settings = Pick<AppConfig, 'cloudinary' | 'uploadDir'>;

/** Saves a product photo and returns its address: on Cloudinary when set up, else on this machine. */
export async function savePhoto({ cloudinary, uploadDir }: Settings, data: Buffer, extension: string, send = fetch) {
  if (!cloudinary) {
    const name = `${randomUUID()}.${extension}`;
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, name), data);
    return `/api/v1/uploads/${name}`;
  }
  const signed = `folder=shagun&timestamp=${Math.floor(Date.now() / 1000)}`;
  const body = new FormData();
  for (const pair of signed.split('&')) {
    const [name, value] = pair.split('=');
    body.append(name!, value!);
  }
  body.append('api_key', cloudinary.key);
  body.append('signature', createHash('sha1').update(signed + cloudinary.secret).digest('hex'));
  body.append('file', new Blob([new Uint8Array(data)]), `photo.${extension}`);
  const reply = await send(`https://api.cloudinary.com/v1_1/${cloudinary.cloud}/image/upload`, {
    method: 'POST', body, signal: AbortSignal.timeout(20_000),
  });
  if (!reply.ok) throw new ServiceUnavailableException('The photo could not be saved. Please try again.');
  return ((await reply.json()) as { secure_url: string }).secure_url;
}
