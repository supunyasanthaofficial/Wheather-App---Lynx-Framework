import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';

import { type CacheStore, RedisCacheStore } from '../cache.js';
import type { ServerConfig } from '../config.js';

export async function registerSecurityPlugins(
  app: FastifyInstance,
  config: ServerConfig,
  cache: CacheStore,
): Promise<void> {
  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

  await app.register(cors, {
    origin: (origin, cb) => {
      // Allow native mobile / non-browser clients (no Origin header)
      if (!origin) {
        cb(null, true);
        return;
      }
      if (
        config.corsOriginList.includes('*') ||
        config.corsOriginList.includes(origin)
      ) {
        cb(null, true);
        return;
      }
      cb(new Error('Origin not allowed by CORS'), false);
    },
    methods: ['GET', 'OPTIONS'],
  });

  await app.register(rateLimit, {
    max: config.RATE_LIMIT_MAX,
    timeWindow: config.RATE_LIMIT_WINDOW_MS,
    ...(cache instanceof RedisCacheStore ? { redis: cache.client } : {}),
    allowList: (req) => req.url === '/healthz' || req.url === '/readyz',
  });

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Invalid request parameters',
        details: err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    const statusCode =
      typeof (err as { statusCode?: number }).statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 502;

    if (statusCode === 429) {
      return reply.status(429).send({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded. Please try again shortly.',
      });
    }

    if (statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({
        error: 'Client Error',
        message: 'Request rejected',
      });
    }

    app.log.error({ err }, 'Upstream or internal error');
    return reply.status(502).send({
      error: 'Bad Gateway',
      message: 'Weather upstream service temporarily unavailable',
    });
  });
}
