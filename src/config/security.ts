export const ALLOWED_API_HOSTS = new Set<string>([
  'api.open-meteo.com',
  'air-quality-api.open-meteo.com',
  'geocoding-api.open-meteo.com',
  'api.bigdatacloud.net',
  'ipwho.is',
]);

export const SECURITY_LIMITS = {
  maxSearchQueryLength: 64,
  minSearchQueryLength: 1,
  maxSavedCities: 12,
  coordinatePrecision: 2,
  requestTimeoutMs: 6500,
  maxRetries: 1,
  retryBaseDelayMs: 350,
} as const;

export const CACHE_CONFIG = {
  weatherTtlMs: 5 * 60 * 1000, // 5 minutes fresh
  weatherStaleTtlMs: 30 * 60 * 1000, // 30 minutes stale fallback
  searchTtlMs: 15 * 60 * 1000, // 15 minutes
  maxWeatherEntries: 25,
  maxSearchEntries: 40,
} as const;

/**
 * Enforces HTTPS-only requests to explicitly allowlisted API hosts
 * and rejects URLs containing embedded credentials.
 */
export function assertSafeApiUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Blocked invalid API URL');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`Blocked insecure protocol: ${parsed.protocol}`);
  }

  if (parsed.username || parsed.password) {
    throw new Error('Blocked URL with embedded credentials');
  }

  if (!ALLOWED_API_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Blocked untrusted API host: ${parsed.hostname}`);
  }

  return parsed;
}

/**
 * Strips control characters and unsafe markup characters, collapses whitespace,
 * and caps length to protect geocoding endpoints and UI rendering.
 */
export function sanitizeSearchQuery(raw: string): string {
  const cleaned = raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length > SECURITY_LIMITS.maxSearchQueryLength) {
    return cleaned.slice(0, SECURITY_LIMITS.maxSearchQueryLength).trim();
  }
  return cleaned;
}

export function isValidCoordinates(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * Rounds coordinates to ~1.1km precision (2 decimal places) to protect exact
 * user location privacy and maximize cache hit ratios across nearby requests.
 */
export function roundCoordinate(
  value: number,
  precision: number = SECURITY_LIMITS.coordinatePrecision,
): number {
  if (!Number.isFinite(value)) {
    throw new Error('Invalid coordinate value');
  }
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

export function sanitizeDisplayText(
  value: unknown,
  fallback: string,
  maxLength = 80,
): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}
