import type { FastifyInstance } from 'fastify';

import type { CacheStore } from '../cache.js';

export function registerHealthRoutes(
  app: FastifyInstance,
  cache: CacheStore,
): void {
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
}
