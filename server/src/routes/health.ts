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

  app.get('/metrics', async (_req, reply) => {
    const uptimeSeconds = Math.floor(process.uptime());
    const lines = [
      '# HELP lynx_bff_uptime_seconds Process uptime in seconds',
      '# TYPE lynx_bff_uptime_seconds gauge',
      `lynx_bff_uptime_seconds ${uptimeSeconds}`,
      '# HELP lynx_bff_info Service metadata',
      '# TYPE lynx_bff_info gauge',
      `lynx_bff_info{cache_backend="${cache.backend}"} 1`,
      '',
    ];
    return reply
      .header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
      .send(lines.join('\n'));
  });
}
