import type { FastifyInstance } from 'fastify';

import type { ServerConfig } from '../config.js';
import { coordinatesQuerySchema, searchQuerySchema } from '../validation.js';
import type { WeatherProxyService } from '../weatherService.js';

export function registerWeatherRoutes(
  app: FastifyInstance,
  service: WeatherProxyService,
  config: ServerConfig,
): void {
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
}
