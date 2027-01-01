import { describe, expect, it } from 'vitest';
import { loadConfig } from './load-config.js';

const valid = { DATABASE_URL: 'postgres://u:p@127.0.0.1:5433/shagun', FRONTEND_ORIGIN: 'http://localhost:3000' };

describe('loadConfig', () => {
  it('applies defaults', () => expect(loadConfig(valid)).toMatchObject({ port: 4000, nodeEnv: 'development' }));

  it('names a missing variable', () =>
    expect(() => loadConfig({ ...valid, DATABASE_URL: undefined })).toThrow('DATABASE_URL'));

  it('rejects a bad port', () => expect(() => loadConfig({ ...valid, PORT: 'abc' })).toThrow('PORT'));

  const live = {
    ...valid, NODE_ENV: 'production', RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 's',
    RESEND_API_KEY: 're_x', CLOUDINARY_URL: 'cloudinary://key:secret@cloud',
  };

  it('listens only to this machine unless in production', () => {
    expect(loadConfig(valid).host).toBe('127.0.0.1');
    expect(loadConfig(live).host).toBe('0.0.0.0');
  });

  it.each(['RAZORPAY_KEY_ID', 'RESEND_API_KEY', 'CLOUDINARY_URL'])('refuses production without %s', (name) =>
    expect(() => loadConfig({ ...live, [name]: '' })).toThrow(name));

  it('refuses a Cloudinary address it cannot read', () =>
    expect(() => loadConfig({ ...valid, CLOUDINARY_URL: 'https://example.com' })).toThrow('CLOUDINARY_URL'));
});
