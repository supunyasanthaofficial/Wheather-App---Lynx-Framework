import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';

import {
  type CacheStore,
  RedisCacheStore,
  createCacheStore,
} from './cache.js';
import { type ServerConfig, loadConfig } from './config.js';
import { coordinatesQuerySchema, searchQuerySchema } from './validation.js';
import { type FetchLike, WeatherProxyService } from './weatherService.js';

export interface BuildServerOptions {
  config?: ServerConfig;
  cache?: CacheStore;
  fetchImpl?: FetchLike;
  logger?: boolean;
}

export async function buildServer(
  options: BuildServerOptions = {},
): Promise<FastifyInstance> {
  const config = options.config ?? loadConfig();
  const cache = options.cache ?? createCacheStore(config.REDIS_URL);
  const service = new WeatherProxyService(cache, config, options.fetchImpl);

  const app = Fastify({
    trustProxy: true,
    logger:
      options.logger === false
        ? false
        : {
            level: config.NODE_ENV === 'production' ? 'info' : 'debug',
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'req.headers["x-forwarded-for"]',
              ],
              censor: '[REDACTED]',
            },
          },
  });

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

  app.get('/healthz', async () => ({
    status: 'ok',
    service: 'lynx-weather-bff',
    cacheBackend: cache.backend,
  }));

  app.get('/readyz', async (_req, reply) => {
    const ready = await cache.isReady();
    if (!ready) {
      return reply.status(503).send({
        status: 'degraded',
        cacheBackend: cache.backend,
      });
    }
    return {
      status: 'ready',
      cacheBackend: cache.backend,
    };
  });

  app.get('/api/v1/weather', async (req, reply) => {
    const { lat, lon } = coordinatesQuerySchema.parse(req.query);
    const data = await service.getWeather(lat, lon);

    reply.header('X-Cache', data.cached ? 'HIT' : 'MISS');
    reply.header('X-Geo-Grid', data.gridKey);
    reply.header(
      'Cache-Control',
      `public, max-age=${config.WEATHER_CACHE_TTL_SEC}, stale-while-revalidate=${config.WEATHER_CACHE_TTL_SEC * 2}`,
    );

    return data;
  });

  app.get('/api/v1/search', async (req, reply) => {
    const { q } = searchQuerySchema.parse(req.query);
    const data = await service.searchCities(q);

    reply.header('X-Cache', data.cached ? 'HIT' : 'MISS');
    reply.header(
      'Cache-Control',
      `public, max-age=${config.SEARCH_CACHE_TTL_SEC}`,
    );

    return data;
  });

  app.get('/api/v1/reverse-geocode', async (req, reply) => {
    const { lat, lon } = coordinatesQuerySchema.parse(req.query);
    const data = await service.reverseGeocode(lat, lon);

    reply.header('X-Cache', data.cached ? 'HIT' : 'MISS');
    reply.header('X-Geo-Grid', data.gridKey);
    reply.header(
      'Cache-Control',
      `public, max-age=${config.SEARCH_CACHE_TTL_SEC}`,
    );

    return data;
  });

  app.addHook('onClose', async () => {
    await cache.close();
  });

  return app;
}
