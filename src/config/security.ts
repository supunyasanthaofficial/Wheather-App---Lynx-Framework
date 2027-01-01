export const ALLOWED_API_HOSTS = new Set<string>([
  'api.open-meteo.com',
  'air-quality-api.open-meteo.com',
  'archive-api.open-meteo.com',
  'geocoding-api.open-meteo.com',
  'api.bigdatacloud.net',
  'ipwho.is',
  'api.rainviewer.com',
  'tilecache.rainviewer.com',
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

let configuredBffOrigin: string | null = null;

function isLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1';
}

/**
 * Optionally configures a Backend-for-Frontend (BFF) base URL for the Lynx app.
 * Remote BFF origins must use HTTPS; HTTP is only permitted for local loopback dev.
 */
export function configureBffBaseUrl(rawUrl: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) {
    configuredBffOrigin = null;
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid BFF base URL');
  }

  if (parsed.username || parsed.password) {
    throw new Error('BFF URL must not contain credentials');
  }

  const isSecure =
    parsed.protocol === 'https:' ||
    (parsed.protocol === 'http:' && isLoopbackHost(parsed.hostname));

  if (!isSecure) {
    throw new Error(`Insecure BFF protocol: ${parsed.protocol}`);
  }

  configuredBffOrigin = parsed.origin;
  return configuredBffOrigin;
}

export function getBffBaseUrl(): string | null {
  return configuredBffOrigin;
}

/**
 * Enforces HTTPS-only requests to explicitly allowlisted API hosts
 * (or the explicitly configured BFF origin) and rejects embedded credentials.
 */
export function assertSafeApiUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Blocked invalid API URL');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Blocked URL with embedded credentials');
  }

  if (configuredBffOrigin && parsed.origin === configuredBffOrigin) {
    return parsed;
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`Blocked insecure protocol: ${parsed.protocol}`);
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
