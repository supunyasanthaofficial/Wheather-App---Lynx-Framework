import Fastify, { type FastifyInstance } from 'fastify';

import { type CacheStore, createCacheStore } from './cache.js';
import { type ServerConfig, loadConfig } from './config.js';
import { registerSecurityPlugins } from './plugins/security.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerSyncRoutes } from './routes/sync.js';
import { registerWeatherRoutes } from './routes/weather.js';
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

  await registerSecurityPlugins(app, config, cache);
  registerHealthRoutes(app, cache);
  registerWeatherRoutes(app, service, config);
  registerSyncRoutes(app, cache, service);

  app.addHook('onClose', async () => {
    await cache.close();
  });

  return app;
}
