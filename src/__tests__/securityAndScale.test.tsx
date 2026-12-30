import { afterEach, beforeEach, expect, test } from '@rstest/core';

import {
  assertSafeApiUrl,
  configureBffBaseUrl,
  isValidCoordinates,
  roundCoordinate,
  sanitizeSearchQuery,
} from '../config/security.js';
import {
  PRESET_CITIES,
  fetchJsonWithTimeout,
  fetchWeatherBundle,
  searchCities,
} from '../services/weatherApi.js';
import {
  TtlCache,
  clearWeatherCaches,
  dedupeInFlight,
} from '../services/weatherCache.js';
import {
  validateAirQualityResponse,
  validateForecastResponse,
  validateGeocodingResponse,
  validateIpWhoIsResponse,
} from '../utils/apiValidation.js';

const originalFetch = globalThis.fetch;

beforeEach(() => {
  clearWeatherCaches();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  configureBffBaseUrl(null);
  clearWeatherCaches();
});

function createValidForecastPayload() {
  return {
    current: {
      time: '2026-12-10T10:00',
      temperature_2m: 19.5,
      relative_humidity_2m: 62,
      apparent_temperature: 18.8,
      is_day: 1,
      precipitation: 0,
      weather_code: 1,
      cloud_cover: 20,
      pressure_msl: 1016,
      wind_speed_10m: 14,
      wind_direction_10m: 220,
      wind_gusts_10m: 22,
    },
    hourly: {
      time: ['2026-12-10T10:00', '2026-12-10T11:00'],
      temperature_2m: [19.5, 20.5],
      apparent_temperature: [18.8, 19.8],
      precipitation_probability: [10, 15],
      weather_code: [1, 2],
      wind_speed_10m: [14, 15],
      uv_index: [5, 6],
      is_day: [1, 1],
      visibility: [16000, 16000],
    },
    daily: {
      time: ['2026-12-10'],
      weather_code: [1],
      temperature_2m_max: [22],
      temperature_2m_min: [14],
      sunrise: ['2026-12-10T06:45'],
      sunset: ['2026-12-10T17:15'],
      uv_index_max: [6],
      precipitation_sum: [0],
      precipitation_probability_max: [15],
      wind_speed_10m_max: [20],
    },
  };
}

test('assertSafeApiUrl enforces HTTPS and explicit host allowlist', () => {
  expect(
    assertSafeApiUrl('https://api.open-meteo.com/v1/forecast?latitude=37.77')
      .hostname,
  ).toBe('api.open-meteo.com');

  expect(() =>
    assertSafeApiUrl('http://api.open-meteo.com/v1/forecast'),
  ).toThrow(/insecure protocol/i);

  expect(() =>
    assertSafeApiUrl('https://evil.example.com/v1/forecast'),
  ).toThrow(/untrusted API host/i);

  expect(() =>
    assertSafeApiUrl('https://user:pass@api.open-meteo.com/v1/forecast'),
  ).toThrow(/credentials/i);
});

test('sanitizeSearchQuery strips unsafe chars and caps length', () => {
  expect(sanitizeSearchQuery('  <Tokyo>\u0000  `Japan`  ')).toBe(
    'Tokyo Japan',
  );
  const longInput = 'A'.repeat(120);
  expect(sanitizeSearchQuery(longInput).length).toBe(64);
});

test('coordinate validation and privacy rounding enforce safe bounds', () => {
  expect(isValidCoordinates(37.7749, -122.4194)).toBe(true);
  expect(isValidCoordinates(95, 0)).toBe(false);
  expect(isValidCoordinates(Number.NaN, 10)).toBe(false);
  expect(roundCoordinate(37.774921)).toBe(37.77);
  expect(roundCoordinate(-122.419416)).toBe(-122.42);
});

test('runtime API validators accept valid payloads and reject malformed ones', () => {
  expect(() => validateForecastResponse(createValidForecastPayload())).not.toThrow();
  expect(() => validateForecastResponse({ current: null })).toThrow();

  expect(validateAirQualityResponse({ current: { us_aqi: 42, pm2_5: 'bad' } })).toEqual({
    current: {
      us_aqi: 42,
      pm2_5: undefined,
      pm10: undefined,
      ozone: undefined,
      nitrogen_dioxide: undefined,
    },
  });

  const geo = validateGeocodingResponse({
    results: [
      { id: 1, name: 'Paris', country: 'France', latitude: 48.85, longitude: 2.35 },
      { id: 2, name: 'Invalid', country: 'Nowhere', latitude: 999, longitude: 0 },
    ],
  });
  expect(geo).toHaveLength(1);
  expect(geo[0].name).toBe('Paris');

  expect(validateIpWhoIsResponse({ success: false })).toBeNull();
});

test('TtlCache supports fresh hits, stale fallback, expiration, and LRU eviction', () => {
  const cache = new TtlCache<string>(2, 1000, 3000);
  cache.set('a', 'one', 1000, 3000, 0);
  cache.set('b', 'two', 1000, 3000, 0);

  // Access 'a' so 'b' becomes least-recently-used
  expect(cache.get('a', 500)).toEqual({ value: 'one', isFresh: true });
  cache.set('c', 'three', 1000, 3000, 500);

  expect(cache.size).toBe(2);
  expect(cache.get('b', 600)).toBeNull();
  expect(cache.get('a', 1500)).toEqual({ value: 'one', isFresh: false });
  expect(cache.get('a', 3500)).toBeNull();
});

test('dedupeInFlight coalesces concurrent requests into a single execution', async () => {
  let calls = 0;
  const task = () =>
    dedupeInFlight('same-key', async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 15));
      return 'shared-result';
    });

  const [r1, r2, r3] = await Promise.all([task(), task(), task()]);
  expect(calls).toBe(1);
  expect([r1, r2, r3]).toEqual([
    'shared-result',
    'shared-result',
    'shared-result',
  ]);
});

test('fetchWeatherBundle caches live responses and deduplicates concurrent fetches', async () => {
  let fetchCount = 0;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    fetchCount += 1;
    const url = String(input);
    const body = url.includes('air-quality')
      ? { current: { us_aqi: 25, pm2_5: 6.1, pm10: 12.2, ozone: 38, nitrogen_dioxide: 10 } }
      : createValidForecastPayload();

    return {
      ok: true,
      status: 200,
      json: async () => body,
    } as Response;
  }) as typeof fetch;

  const city = PRESET_CITIES[0];
  const [first, second] = await Promise.all([
    fetchWeatherBundle(city),
    fetchWeatherBundle(city),
  ]);

  // 1 forecast + 1 air quality + 1 historical archive request shared across both concurrent callers
  expect(fetchCount).toBe(3);
  expect(first.source).toBe('live');
  expect(second.source).toBe('live');

  // Subsequent call hits fresh TTL cache with zero extra network calls
  const third = await fetchWeatherBundle(city);
  expect(fetchCount).toBe(3);
  expect(third.current.temperature).toBe(19.5);
});

test('fetchWeatherBundle falls back safely when upstream returns malformed JSON', async () => {
  globalThis.fetch = (async () =>
    ({
      ok: true,
      status: 200,
      json: async () => ({ malformed: true }),
    }) as Response) as typeof fetch;

  const bundle = await fetchWeatherBundle(PRESET_CITIES[1]);
  expect(bundle.source).toBe('fallback');
  expect(bundle.location.id).toBe('tokyo');
});

test('fetchJsonWithTimeout blocks untrusted hosts before invoking fetch', async () => {
  let called = false;
  globalThis.fetch = (async () => {
    called = true;
    throw new Error('Should not be called');
  }) as typeof fetch;

  await expect(
    fetchJsonWithTimeout('https://untrusted.example.com/data'),
  ).rejects.toThrow(/untrusted API host/i);
  expect(called).toBe(false);
});

test('searchCities caches results and sanitizes input', async () => {
  let calls = 0;
  globalThis.fetch = (async () => {
    calls += 1;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        results: [
          {
            id: 42,
            name: 'Seoul',
            country: 'South Korea',
            latitude: 37.5665,
            longitude: 126.978,
            timezone: 'Asia/Seoul',
          },
        ],
      }),
    } as Response;
  }) as typeof fetch;

  const r1 = await searchCities('  <Seoul>  ');
  const r2 = await searchCities('seoul');
  expect(calls).toBe(1);
  expect(r1[0].name).toBe('Seoul');
  expect(r1[0].latitude).toBe(37.57);
  expect(r2[0].name).toBe('Seoul');
});

test('configureBffBaseUrl routes weather calls through BFF and rejects insecure remote HTTP', async () => {
  expect(() => configureBffBaseUrl('http://remote.example.com')).toThrow(
    /Insecure BFF protocol/i,
  );

  configureBffBaseUrl('http://localhost:8787');
  let requestedUrl = '';
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    requestedUrl = String(input);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        forecast: createValidForecastPayload(),
        airQuality: { current: { us_aqi: 19, pm2_5: 5.0, pm10: 10.0, ozone: 30, nitrogen_dioxide: 8 } },
      }),
    } as Response;
  }) as typeof fetch;

  const bundle = await fetchWeatherBundle(PRESET_CITIES[0]);
  expect(requestedUrl).toBe(
    'http://localhost:8787/api/v1/weather?lat=37.77&lon=-122.42',
  );
  expect(bundle.source).toBe('live');
  expect(bundle.airQuality.usAqi).toBe(19);
});
