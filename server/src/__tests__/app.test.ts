import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { buildServer } from '../app.js';
import { MemoryCacheStore } from '../cache.js';
import { loadConfig } from '../config.js';
import type { FetchLike } from '../weatherService.js';

function createValidForecastPayload() {
  return {
    current: {
      time: '2026-12-10T10:00',
      temperature_2m: 21.2,
      relative_humidity_2m: 58,
      apparent_temperature: 20.5,
      is_day: 1,
      precipitation: 0,
      weather_code: 0,
      cloud_cover: 10,
      pressure_msl: 1018,
      wind_speed_10m: 12,
      wind_direction_10m: 180,
      wind_gusts_10m: 19,
    },
    hourly: {
      time: ['2026-12-10T10:00'],
      temperature_2m: [21.2],
      apparent_temperature: [20.5],
      precipitation_probability: [5],
      weather_code: [0],
      wind_speed_10m: [12],
      uv_index: [6],
      is_day: [1],
      visibility: [16000],
    },
    daily: {
      time: ['2026-12-10'],
      weather_code: [0],
      temperature_2m_max: [24],
      temperature_2m_min: [15],
      sunrise: ['2026-12-10T06:40'],
      sunset: ['2026-12-10T17:20'],
      uv_index_max: [6],
      precipitation_sum: [0],
      precipitation_probability_max: [10],
      wind_speed_10m_max: [18],
    },
  };
}

describe('Lynx Weather BFF Server', () => {
  const instances: FastifyInstance[] = [];

  afterEach(async () => {
    while (instances.length > 0) {
      const app = instances.pop();
      await app?.close();
    }
  });

  it('serves healthz and readyz probes', async () => {
    const app = await buildServer({
      config: loadConfig({ NODE_ENV: 'test' }),
      cache: new MemoryCacheStore(),
      logger: false,
    });
    instances.push(app);

    const health = await app.inject({ method: 'GET', url: '/healthz' });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({
      status: 'ok',
      service: 'lynx-weather-bff',
      cacheBackend: 'memory',
    });

    const ready = await app.inject({ method: 'GET', url: '/readyz' });
    expect(ready.statusCode).toBe(200);
    expect(ready.json().status).toBe('ready');
  });

  it('caches weather by geo-grid cell across nearby coordinates and sets Cache-Control', async () => {
    let upstreamCalls = 0;
    const mockFetch: FetchLike = async (input) => {
      upstreamCalls += 1;
      const url = String(input);
      const body = url.includes('air-quality')
        ? { current: { us_aqi: 28, pm2_5: 7.2, pm10: 14.0, ozone: 35, nitrogen_dioxide: 11 } }
        : createValidForecastPayload();

      return {
        ok: true,
        status: 200,
        json: async () => body,
      } as Response;
    };

    const app = await buildServer({
      config: loadConfig({ NODE_ENV: 'test', WEATHER_CACHE_TTL_SEC: '300' }),
      cache: new MemoryCacheStore(),
      fetchImpl: mockFetch,
      logger: false,
    });
    instances.push(app);

    // First call: MISS
    const res1 = await app.inject({
      method: 'GET',
      url: '/api/v1/weather?lat=37.7741&lon=-122.4191',
    });
    expect(res1.statusCode).toBe(200);
    expect(res1.headers['x-cache']).toBe('MISS');
    expect(res1.headers['x-geo-grid']).toBe('37.77,-122.42');
    expect(res1.headers['cache-control']).toContain('max-age=300');
    expect(upstreamCalls).toBe(2);

    // Second call with slightly different coordinates in same geo-grid cell: HIT
    const res2 = await app.inject({
      method: 'GET',
      url: '/api/v1/weather?lat=37.7749&lon=-122.4199',
    });
    expect(res2.statusCode).toBe(200);
    expect(res2.headers['x-cache']).toBe('HIT');
    expect(upstreamCalls).toBe(2);
  });

  it('rejects out-of-bounds coordinates and unsafe empty search queries with 400', async () => {
    const app = await buildServer({
      config: loadConfig({ NODE_ENV: 'test' }),
      cache: new MemoryCacheStore(),
      logger: false,
    });
    instances.push(app);

    const badCoords = await app.inject({
      method: 'GET',
      url: '/api/v1/weather?lat=120&lon=0',
    });
    expect(badCoords.statusCode).toBe(400);
    expect(badCoords.json().error).toBe('Bad Request');

    const badSearch = await app.inject({
      method: 'GET',
      url: '/api/v1/search?q=%3C%3E',
    });
    expect(badSearch.statusCode).toBe(400);
  });

  it('sanitizes search queries, caches results, and enforces rate limits', async () => {
    let calls = 0;
    const mockFetch: FetchLike = async () => {
      calls += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          results: [
            {
              id: 7,
              name: 'Tokyo',
              country: 'Japan',
              latitude: 35.6762,
              longitude: 139.6503,
              timezone: 'Asia/Tokyo',
            },
          ],
        }),
      } as Response;
    };

    const app = await buildServer({
      config: loadConfig({
        NODE_ENV: 'test',
        RATE_LIMIT_MAX: '2',
        RATE_LIMIT_WINDOW_MS: '60000',
      }),
      cache: new MemoryCacheStore(),
      fetchImpl: mockFetch,
      logger: false,
    });
    instances.push(app);

    const s1 = await app.inject({
      method: 'GET',
      url: '/api/v1/search?q=Tokyo',
    });
    expect(s1.statusCode).toBe(200);
    expect(s1.headers['x-cache']).toBe('MISS');
    expect(s1.json().results[0].latitude).toBe(35.68);

    const s2 = await app.inject({
      method: 'GET',
      url: '/api/v1/search?q=tokyo',
    });
    expect(s2.statusCode).toBe(200);
    expect(s2.headers['x-cache']).toBe('HIT');
    expect(calls).toBe(1);

    // Third request exceeds RATE_LIMIT_MAX=2
    const s3 = await app.inject({
      method: 'GET',
      url: '/api/v1/search?q=tokyo',
    });
    expect(s3.statusCode).toBe(429);
    expect(s3.json().error).toBe('Too Many Requests');
  });

  it('returns sanitized 502 error when upstream fails without leaking internals', async () => {
    const failingFetch: FetchLike = async () => {
      throw new Error('Internal upstream socket secret-token-123');
    };

    const app = await buildServer({
      config: loadConfig({ NODE_ENV: 'test' }),
      cache: new MemoryCacheStore(),
      fetchImpl: failingFetch,
      logger: false,
    });
    instances.push(app);

    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/weather?lat=51.5&lon=-0.12',
    });
    expect(res.statusCode).toBe(502);
    expect(res.body).not.toContain('secret-token-123');
    expect(res.json().error).toBe('Bad Gateway');
  });

  it('serves Prometheus metrics on /metrics', async () => {
    const app = await buildServer({
      config: loadConfig({ NODE_ENV: 'test' }),
      cache: new MemoryCacheStore(),
      logger: false,
    });
    instances.push(app);

    const res = await app.inject({ method: 'GET', url: '/metrics' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.body).toContain('lynx_bff_uptime_seconds');
    expect(res.body).toContain('lynx_bff_info{cache_backend="memory"} 1');
  });

  it('protects device preferences with x-device-token and handles corrupted cache entries', async () => {
    const cache = new MemoryCacheStore();
    const app = await buildServer({
      config: loadConfig({ NODE_ENV: 'test' }),
      cache,
      logger: false,
    });
    instances.push(app);

    const payload = {
      tempUnit: 'F',
      windUnit: 'mph',
      use24Hour: true,
      activeCityId: 'tokyo',
      alertThresholds: { rainProbability: 65, uvIndex: 7, aqi: 90 },
      savedCities: [
        {
          id: 'tokyo',
          name: 'Tokyo',
          latitude: 35.68,
          longitude: 139.69,
          timezone: 'Asia/Tokyo',
        },
      ],
    };

    // Missing token -> 401
    const unauth = await app.inject({
      method: 'PUT',
      url: '/api/v1/preferences/device_abc123',
      payload,
    });
    expect(unauth.statusCode).toBe(401);

    // Valid PUT -> 200
    const saved = await app.inject({
      method: 'PUT',
      url: '/api/v1/preferences/device_abc123',
      headers: { 'x-device-token': 'token-secret-123456' },
      payload,
    });
    expect(saved.statusCode).toBe(200);
    expect(saved.json()).toEqual({ status: 'saved' });

    // Wrong token on GET -> 403
    const forbidden = await app.inject({
      method: 'GET',
      url: '/api/v1/preferences/device_abc123',
      headers: { 'x-device-token': 'wrong-secret-123456' },
    });
    expect(forbidden.statusCode).toBe(403);

    // Matching token on GET -> 200
    const fetched = await app.inject({
      method: 'GET',
      url: '/api/v1/preferences/device_abc123',
      headers: { 'x-device-token': 'token-secret-123456' },
    });
    expect(fetched.statusCode).toBe(200);
    expect(fetched.json()).toEqual(payload);

    // Corrupted cache entry -> 404 instead of 500
    await cache.set('prefs:device_corrupt1', '{bad-json', 60);
    const corruptRes = await app.inject({
      method: 'GET',
      url: '/api/v1/preferences/device_corrupt1',
      headers: { 'x-device-token': 'token-secret-123456' },
    });
    expect(corruptRes.statusCode).toBe(404);
  });

  it('validates /api/v1/weather/stream coordinates before opening SSE', async () => {
    const app = await buildServer({
      config: loadConfig({ NODE_ENV: 'test' }),
      cache: new MemoryCacheStore(),
      logger: false,
    });
    instances.push(app);

    const partial = await app.inject({
      method: 'GET',
      url: '/api/v1/weather/stream?lat=37.77',
    });
    expect(partial.statusCode).toBe(400);
  });
});
