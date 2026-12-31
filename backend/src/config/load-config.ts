import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  FRONTEND_ORIGIN: z.url({ protocol: /^https?$/ }),
});

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  databaseUrl: string;
  frontendOrigin: string;
};

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const result = schema.safeParse(env);
  if (!result.success) {
    // Names only: values may hold secrets.
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid settings. ${problems.join('; ')}`);
  }
  const { NODE_ENV, PORT, DATABASE_URL, FRONTEND_ORIGIN } = result.data;
  return { nodeEnv: NODE_ENV, port: PORT, databaseUrl: DATABASE_URL, frontendOrigin: FRONTEND_ORIGIN };
}
