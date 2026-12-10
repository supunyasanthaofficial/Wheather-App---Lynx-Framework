import type { CacheStore } from './cache.js';
import type { ServerConfig } from './config.js';
import {
  assertSafeUpstreamUrl,
  buildGeoGridKey,
  openMeteoAirQualitySchema,
  openMeteoForecastSchema,
  openMeteoGeocodingSchema,
  reverseGeocodeSchema,
  roundGeoGrid,
} from './validation.js';

export interface WeatherProxyResult {
  gridKey: string;
  cached: boolean;
  fetchedAt: string;
  forecast: ReturnType<typeof openMeteoForecastSchema.parse>;
  airQuality: ReturnType<typeof openMeteoAirQualitySchema.parse>;
}

export interface SearchProxyResult {
  cached: boolean;
  results: Array<{
    id: number;
    name: string;
    country: string;
    admin1?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  }>;
}

export interface ReverseGeocodeProxyResult {
  gridKey: string;
  cached: boolean;
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

export type FetchLike = typeof fetch;

export class WeatherProxyService {
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(
    private readonly cache: CacheStore,
    private readonly config: ServerConfig,
    private readonly fetchImpl: FetchLike = globalThis.fetch,
  ) {}

  private async fetchUpstreamJson(url: string): Promise<unknown> {
    const safeUrl = assertSafeUpstreamUrl(url);
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      this.config.UPSTREAM_TIMEOUT_MS,
    );

    try {
      const res = await this.fetchImpl(safeUrl, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`Upstream HTTP ${res.status}`);
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  private dedupe<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key);
    if (existing) {
      return existing as Promise<T>;
    }
    const promise = fn().finally(() => {
      this.inFlight.delete(key);
    });
    this.inFlight.set(key, promise);
    return promise;
  }

  async getWeather(lat: number, lon: number): Promise<WeatherProxyResult> {
    const roundedLat = roundGeoGrid(lat);
    const roundedLon = roundGeoGrid(lon);
    const gridKey = buildGeoGridKey(roundedLat, roundedLon);
    const cacheKey = `weather:v1:${gridKey}`;

    const cached = await this.cache.get<Omit<WeatherProxyResult, 'cached'>>(
      cacheKey,
    );
    if (cached) {
      return { ...cached, cached: true };
    }

    const fresh = await this.dedupe(cacheKey, async () => {
      const forecastUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${roundedLat}&longitude=${roundedLon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
        `&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m,uv_index,is_day,visibility` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
        `&timezone=auto&forecast_days=7`;

      const aqiUrl =
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${roundedLat}&longitude=${roundedLon}` +
        `&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide`;

      const [rawForecast, rawAqi] = await Promise.all([
        this.fetchUpstreamJson(forecastUrl),
        this.fetchUpstreamJson(aqiUrl).catch(() => ({})),
      ]);

      const forecast = openMeteoForecastSchema.parse(rawForecast);
      const airQuality = openMeteoAirQualitySchema.parse(rawAqi);

      const record: Omit<WeatherProxyResult, 'cached'> = {
        gridKey,
        fetchedAt: new Date().toISOString(),
        forecast,
        airQuality,
      };

      await this.cache.set(
        cacheKey,
        record,
        this.config.WEATHER_CACHE_TTL_SEC,
      );
      return record;
    });

    return { ...fresh, cached: false };
  }

  async searchCities(query: string): Promise<SearchProxyResult> {
    const normalized = query.toLowerCase();
    const cacheKey = `search:v1:${normalized}`;

    const cached = await this.cache.get<SearchProxyResult['results']>(cacheKey);
    if (cached) {
      return { cached: true, results: cached };
    }

    const results = await this.dedupe(cacheKey, async () => {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        query,
      )}&count=6&language=en&format=json`;
      const raw = await this.fetchUpstreamJson(url);
      const parsed = openMeteoGeocodingSchema.parse(raw);
      const mapped = (parsed.results ?? []).map((item) => ({
        ...item,
        latitude: roundGeoGrid(item.latitude),
        longitude: roundGeoGrid(item.longitude),
      }));

      await this.cache.set(cacheKey, mapped, this.config.SEARCH_CACHE_TTL_SEC);
      return mapped;
    });

    return { cached: false, results };
  }

  async reverseGeocode(
    lat: number,
    lon: number,
  ): Promise<ReverseGeocodeProxyResult> {
    const roundedLat = roundGeoGrid(lat);
    const roundedLon = roundGeoGrid(lon);
    const gridKey = buildGeoGridKey(roundedLat, roundedLon);
    const cacheKey = `revgeo:v1:${gridKey}`;

    const cached = await this.cache.get<
      Omit<ReverseGeocodeProxyResult, 'cached'>
    >(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const record = await this.dedupe(cacheKey, async () => {
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${roundedLat}&longitude=${roundedLon}&localityLanguage=en`;
      const raw = await this.fetchUpstreamJson(url);
      const parsed = reverseGeocodeSchema.parse(raw);
      const result: Omit<ReverseGeocodeProxyResult, 'cached'> = {
        gridKey,
        ...parsed,
      };
      await this.cache.set(cacheKey, result, this.config.SEARCH_CACHE_TTL_SEC);
      return result;
    });

    return { ...record, cached: false };
  }
}
