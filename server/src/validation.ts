import { z } from 'zod';

export const ALLOWED_UPSTREAM_HOSTS = new Set([
  'api.open-meteo.com',
  'air-quality-api.open-meteo.com',
  'geocoding-api.open-meteo.com',
  'api.bigdatacloud.net',
]);

export function assertSafeUpstreamUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error(`Blocked insecure upstream protocol: ${parsed.protocol}`);
  }
  if (parsed.username || parsed.password) {
    throw new Error('Blocked upstream URL with credentials');
  }
  if (!ALLOWED_UPSTREAM_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Blocked untrusted upstream host: ${parsed.hostname}`);
  }
  return parsed.toString();
}

export const coordinatesQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lon: z.coerce.number().finite().min(-180).max(180),
});

export const searchQuerySchema = z.object({
  q: z
    .string()
    .transform((s) =>
      s
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001F\u007F<>`]/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .pipe(z.string().min(1).max(64)),
});

export function roundGeoGrid(value: number, precision = 2): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

export function buildGeoGridKey(lat: number, lon: number): string {
  return `${roundGeoGrid(lat).toFixed(2)},${roundGeoGrid(lon).toFixed(2)}`;
}

export const openMeteoForecastSchema = z.object({
  current: z.object({
    time: z.string().min(1),
    temperature_2m: z.number().finite(),
    relative_humidity_2m: z.number().finite(),
    apparent_temperature: z.number().finite(),
    is_day: z.number().finite(),
    precipitation: z.number().finite(),
    weather_code: z.number().finite(),
    cloud_cover: z.number().finite(),
    pressure_msl: z.number().finite(),
    wind_speed_10m: z.number().finite(),
    wind_direction_10m: z.number().finite(),
    wind_gusts_10m: z.number().finite(),
  }),
  hourly: z.object({
    time: z.array(z.string()).min(1),
    temperature_2m: z.array(z.number().finite()),
    apparent_temperature: z.array(z.number().finite()),
    precipitation_probability: z.array(z.number().finite()),
    weather_code: z.array(z.number().finite()),
    wind_speed_10m: z.array(z.number().finite()),
    uv_index: z.array(z.number().finite()),
    is_day: z.array(z.number().finite()),
    visibility: z.array(z.number().finite()),
  }),
  daily: z.object({
    time: z.array(z.string()).min(1),
    weather_code: z.array(z.number().finite()),
    temperature_2m_max: z.array(z.number().finite()),
    temperature_2m_min: z.array(z.number().finite()),
    sunrise: z.array(z.string()),
    sunset: z.array(z.string()),
    uv_index_max: z.array(z.number().finite()),
    precipitation_sum: z.array(z.number().finite()),
    precipitation_probability_max: z.array(z.number().finite()),
    wind_speed_10m_max: z.array(z.number().finite()),
  }),
});

export const openMeteoAirQualitySchema = z.object({
  current: z
    .object({
      us_aqi: z.number().finite().optional(),
      pm2_5: z.number().finite().optional(),
      pm10: z.number().finite().optional(),
      ozone: z.number().finite().optional(),
      nitrogen_dioxide: z.number().finite().optional(),
    })
    .optional(),
});

export const openMeteoGeocodingSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number().finite(),
        name: z.string().min(1).max(80),
        country: z.string().min(1).max(80),
        admin1: z.string().max(80).optional(),
        latitude: z.number().finite().min(-90).max(90),
        longitude: z.number().finite().min(-180).max(180),
        timezone: z.string().max(60).optional(),
      }),
    )
    .optional(),
});

export const reverseGeocodeSchema = z.object({
  city: z.string().max(80).optional(),
  locality: z.string().max(80).optional(),
  principalSubdivision: z.string().max(80).optional(),
  countryName: z.string().max(80).optional(),
});
