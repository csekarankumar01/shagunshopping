import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const optional = z.string().optional().transform((v) => v || undefined);
const paise = (fallback: number) => z.coerce.number().int().min(0).default(fallback);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  FRONTEND_ORIGIN: z.url({ protocol: /^https?$/ }),
  DELIVERY_FEE: paise(4900),
  FREE_DELIVERY_ABOVE: paise(119900),
  FREE_DELIVERY_ABOVE_COD: paise(149900),
  COD_LIMIT: paise(250000),
  RAZORPAY_KEY_ID: optional,
  RAZORPAY_KEY_SECRET: optional,
  RAZORPAY_WEBHOOK_SECRET: optional,
  RESEND_API_KEY: optional,
  MAIL_FROM: z.string().default('ShagunShopping <hello@shagunshopping.local>'),
  SMTP_HOST: z.string().default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().default(1025),
  // cloudinary://key:secret@cloud, as Cloudinary shows it.
  CLOUDINARY_URL: optional.pipe(z.string().regex(/^cloudinary:\/\/[^:@/]+:[^:@/]+@[\w-]+$/, 'Not a Cloudinary address').optional()),
  RATE_LIMIT: z.enum(['on', 'off']).optional(),
  UPLOAD_DIR: z.string().default(fileURLToPath(new URL('../../uploads', import.meta.url))),
});

export type AppConfig = ReturnType<typeof loadConfig>;

export function loadConfig(env: NodeJS.ProcessEnv) {
  const result = schema.safeParse(env);
  if (!result.success) {
    // Names only: values may hold secrets.
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid settings. ${problems.join('; ')}`);
  }
  const v = result.data;
  const razorpay =
    v.RAZORPAY_KEY_ID && v.RAZORPAY_KEY_SECRET
      ? { keyId: v.RAZORPAY_KEY_ID, keySecret: v.RAZORPAY_KEY_SECRET, webhookSecret: v.RAZORPAY_WEBHOOK_SECRET }
      : null;
  const production = v.NODE_ENV === 'production';
  // Without these a live shop would take free orders, lose sign-in codes or lose photos.
  const missing = [
    !razorpay && 'RAZORPAY_KEY_ID', !v.RESEND_API_KEY && 'RESEND_API_KEY', !v.CLOUDINARY_URL && 'CLOUDINARY_URL',
  ].filter(Boolean);
  if (production && missing.length) throw new Error(`Invalid settings. Required in production: ${missing.join(', ')}`);
  const cloud = v.CLOUDINARY_URL ? new URL(v.CLOUDINARY_URL) : null;
  return {
    nodeEnv: v.NODE_ENV,
    port: v.PORT,
    // A host reaches the app over its network; on a laptop nothing else should.
    host: production ? '0.0.0.0' : '127.0.0.1',
    databaseUrl: v.DATABASE_URL,
    frontendOrigin: v.FRONTEND_ORIGIN,
    deliveryFee: v.DELIVERY_FEE,
    freeDeliveryAbove: v.FREE_DELIVERY_ABOVE,
    freeDeliveryAboveCod: v.FREE_DELIVERY_ABOVE_COD,
    codLimit: v.COD_LIMIT,
    razorpay,
    // Tests queue mail but never send it.
    mail: {
      transport: v.NODE_ENV === 'test' ? ('none' as const) : v.RESEND_API_KEY ? ('resend' as const) : ('smtp' as const),
      from: v.MAIL_FROM,
      resendApiKey: v.RESEND_API_KEY,
      smtpHost: v.SMTP_HOST,
      smtpPort: v.SMTP_PORT,
    },
    uploadDir: v.UPLOAD_DIR,
    cloudinary: cloud ? { cloud: cloud.hostname, key: cloud.username, secret: cloud.password } : null,
    // Off in tests unless asked for, so they can sign in as often as they need.
    rateLimit: v.NODE_ENV === 'production' || (v.RATE_LIMIT ?? (v.NODE_ENV === 'test' ? 'off' : 'on')) === 'on',
  };
}
