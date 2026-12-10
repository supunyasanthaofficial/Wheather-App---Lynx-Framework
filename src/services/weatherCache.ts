import { CACHE_CONFIG, roundCoordinate } from '../config/security.js';
import type { CityLocation, WeatherBundle } from '../types/weather.js';

interface CacheEntry<T> {
  value: T;
  freshUntil: number;
  staleUntil: number;
}

export interface CacheLookup<T> {
  value: T;
  isFresh: boolean;
}

/**
 * Bounded LRU-style in-memory TTL cache supporting both fresh hits and
 * stale-while-error fallback to protect mobile memory and minimize API calls.
 */
export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly maxEntries: number,
    private readonly defaultFreshTtlMs: number,
    private readonly defaultStaleTtlMs: number = defaultFreshTtlMs,
  ) {}

  get(key: string, now: number = Date.now()): CacheLookup<T> | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (now > entry.staleUntil) {
      this.store.delete(key);
      return null;
    }

    // Refresh LRU insertion order
    this.store.delete(key);
    this.store.set(key, entry);

    return {
      value: entry.value,
      isFresh: now <= entry.freshUntil,
    };
  }

  set(
    key: string,
    value: T,
    freshTtlMs: number = this.defaultFreshTtlMs,
    staleTtlMs: number = this.defaultStaleTtlMs,
    now: number = Date.now(),
  ): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      freshUntil: now + freshTtlMs,
      staleUntil: now + Math.max(freshTtlMs, staleTtlMs),
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

const inFlightRequests = new Map<string, Promise<unknown>>();

/**
 * Coalesces concurrent identical requests into a single in-flight Promise.
 */
export function dedupeInFlight<T>(
  key: string,
  fetcher: () => Promise<T>,
): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = fetcher().finally(() => {
    inFlightRequests.delete(key);
  });

  inFlightRequests.set(key, promise);
  return promise;
}

export function buildCoordinateCacheKey(
  latitude: number,
  longitude: number,
): string {
  return `${roundCoordinate(latitude).toFixed(2)},${roundCoordinate(longitude).toFixed(2)}`;
}

export const weatherBundleCache = new TtlCache<WeatherBundle>(
  CACHE_CONFIG.maxWeatherEntries,
  CACHE_CONFIG.weatherTtlMs,
  CACHE_CONFIG.weatherStaleTtlMs,
);

export const citySearchCache = new TtlCache<CityLocation[]>(
  CACHE_CONFIG.maxSearchEntries,
  CACHE_CONFIG.searchTtlMs,
  CACHE_CONFIG.searchTtlMs,
);

export function clearWeatherCaches(): void {
  weatherBundleCache.clear();
  citySearchCache.clear();
  inFlightRequests.clear();
}
