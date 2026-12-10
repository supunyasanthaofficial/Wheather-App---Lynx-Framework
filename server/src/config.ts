import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  HOST: z.string().min(1).default('0.0.0.0'),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:8080'),
  REDIS_URL: z.string().url().optional(),
  RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(10000).default(60),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60000),
  WEATHER_CACHE_TTL_SEC: z.coerce.number().int().min(30).max(3600).default(300),
  SEARCH_CACHE_TTL_SEC: z.coerce.number().int().min(60).max(86400).default(900),
  UPSTREAM_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(6500),
});

export type ServerConfig = z.infer<typeof envSchema> & {
  corsOriginList: string[];
};

export function loadConfig(
  env: Record<string, string | undefined> = process.env,
): ServerConfig {
  const parsed = envSchema.parse({
    ...env,
    REDIS_URL: env.REDIS_URL?.trim() ? env.REDIS_URL.trim() : undefined,
  });

  const corsOriginList = parsed.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    ...parsed,
    corsOriginList,
  };
}
