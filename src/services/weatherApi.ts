import {
  SECURITY_LIMITS,
  assertSafeApiUrl,
  getBffBaseUrl,
  isValidCoordinates,
  roundCoordinate,
  sanitizeSearchQuery,
} from '../config/security.js';
import type {
  AirQualityData,
  CityLocation,
  DailyForecastItem,
  HourlyForecastItem,
  WeatherBundle,
} from '../types/weather.js';
import {
  validateAirQualityResponse,
  validateForecastResponse,
  validateGeocodingResponse,
  validateIpWhoIsResponse,
  validateReverseGeocodeResponse,
} from '../utils/apiValidation.js';
import { formatDayName, formatHourLabel } from '../utils/weatherCodes.js';
import {
  buildCoordinateCacheKey,
  citySearchCache,
  dedupeInFlight,
  weatherBundleCache,
} from './weatherCache.js';

export const PRESET_CITIES: CityLocation[] = [
  {
    id: 'san-francisco',
    name: 'San Francisco',
    country: 'United States',
    admin1: 'California',
    latitude: 37.7749,
    longitude: -122.4194,
    timezone: 'America/Los_Angeles',
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    admin1: 'Tokyo',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    admin1: 'England',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
  },
  {
    id: 'new-york',
    name: 'New York',
    country: 'United States',
    admin1: 'New York',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
  },
  {
    id: 'dubai',
    name: 'Dubai',
    country: 'United Arab Emirates',
    admin1: 'Dubai',
    latitude: 25.2048,
    longitude: 55.2708,
    timezone: 'Asia/Dubai',
  },
  {
    id: 'reykjavik',
    name: 'Reykjavik',
    country: 'Iceland',
    admin1: 'Capital Region',
    latitude: 64.1466,
    longitude: -21.9426,
    timezone: 'Atlantic/Reykjavik',
  },
];

class HttpStatusError extends Error {
  constructor(public readonly status: number) {
    super(`HTTP ${status}`);
    this.name = 'HttpStatusError';
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export interface FetchJsonOptions {
  signal?: AbortSignal;
  retries?: number;
}

export async function fetchJsonWithTimeout(
  url: string,
  options: FetchJsonOptions = {},
): Promise<unknown> {
  const safeUrl = assertSafeApiUrl(url).toString();
  const maxRetries = options.retries ?? 0;
  let attempt = 0;

  while (true) {
    if (options.signal?.aborted) {
      throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    }

    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    const onExternalAbort = () => controller?.abort();
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });

    const timer = controller
      ? setTimeout(() => controller.abort(), SECURITY_LIMITS.requestTimeoutMs)
      : null;

    try {
      const response = await fetch(safeUrl, {
        ...(controller ? { signal: controller.signal } : {}),
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new HttpStatusError(response.status);
      }
      return await response.json();
    } catch (err) {
      const isClientHttpError =
        err instanceof HttpStatusError && err.status >= 400 && err.status < 500;
      const shouldRetry =
        attempt < maxRetries &&
        !isClientHttpError &&
        !options.signal?.aborted &&
        !isAbortError(err);

      if (!shouldRetry) {
        throw err;
      }

      attempt += 1;
      await delay(
        SECURITY_LIMITS.retryBaseDelayMs * attempt,
        options.signal,
      );
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  }
}

function getBrowserPosition(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.geolocation ||
      typeof navigator.geolocation.getCurrentPosition !== 'function'
    ) {
      reject(new Error('Geolocation unavailable'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      (err) => reject(err),
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 300000 },
    );
  });
}

export async function detectCurrentLocation(): Promise<CityLocation | null> {
  try {
    const rawCoords = await getBrowserPosition();
    if (!isValidCoordinates(rawCoords.latitude, rawCoords.longitude)) {
      throw new Error('Invalid GPS coordinates');
    }

    // Round coordinates (~1.1 km) to protect exact user location privacy
    const latitude = roundCoordinate(rawCoords.latitude);
    const longitude = roundCoordinate(rawCoords.longitude);

    let name = 'Current Location';
    let country = 'Local GPS';
    let admin1: string | undefined;

    try {
      const bffBase = getBffBaseUrl();
      const reverseUrl = bffBase
        ? `${bffBase}/api/v1/reverse-geocode?lat=${latitude}&lon=${longitude}`
        : `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
      const rawGeo = await fetchJsonWithTimeout(reverseUrl);
      const geo = validateReverseGeocodeResponse(rawGeo);
      name = geo.city || geo.locality || name;
      country = geo.countryName || country;
      admin1 = geo.principalSubdivision;
    } catch {
      // Keep coordinate-based fallback label
    }

    return {
      id: `gps-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
      name,
      country,
      admin1,
      latitude,
      longitude,
    };
  } catch {
    try {
      const rawIp = await fetchJsonWithTimeout('https://ipwho.is/');
      const ipData = validateIpWhoIsResponse(rawIp);
      if (ipData) {
        const latitude = roundCoordinate(ipData.latitude);
        const longitude = roundCoordinate(ipData.longitude);
        return {
          id: `ip-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
          name: ipData.city || 'My Location',
          country: ipData.country || 'Detected',
          admin1: ipData.region,
          latitude,
          longitude,
          timezone: ipData.timezone,
        };
      }
    } catch {
      // Network unavailable
    }
    return null;
  }
}

export async function searchCities(
  query: string,
  options?: { signal?: AbortSignal },
): Promise<CityLocation[]> {
  const sanitized = sanitizeSearchQuery(query);
  if (sanitized.length < SECURITY_LIMITS.minSearchQueryLength) {
    return PRESET_CITIES;
  }

  const normalizedKey = sanitized.toLowerCase();
  const cached = citySearchCache.get(normalizedKey);
  if (cached?.isFresh) {
    return cached.value;
  }

  const localMatches = PRESET_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(normalizedKey) ||
      c.country.toLowerCase().includes(normalizedKey),
  );

  try {
    const results = await dedupeInFlight(`search:${normalizedKey}`, async () => {
      const bffBase = getBffBaseUrl();
      const url = bffBase
        ? `${bffBase}/api/v1/search?q=${encodeURIComponent(sanitized)}`
        : `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            sanitized,
          )}&count=6&language=en&format=json`;
      const rawData = await fetchJsonWithTimeout(url, {
        signal: options?.signal,
      });
      const validated = validateGeocodingResponse(rawData);
      return validated.map((item) => ({
        id: `${item.id}-${roundCoordinate(item.latitude).toFixed(2)}`,
        name: item.name,
        country: item.country,
        admin1: item.admin1,
        latitude: roundCoordinate(item.latitude),
        longitude: roundCoordinate(item.longitude),
        timezone: item.timezone,
      }));
    });

    const resolved = results.length > 0 ? results : localMatches;
    citySearchCache.set(normalizedKey, resolved);
    return resolved;
  } catch (err) {
    if (isAbortError(err)) {
      throw err;
    }
    return localMatches;
  }
}

export interface FetchWeatherOptions {
  signal?: AbortSignal;
  forceRefresh?: boolean;
}

export async function fetchWeatherBundle(
  location: CityLocation,
  options: FetchWeatherOptions = {},
): Promise<WeatherBundle> {
  if (!isValidCoordinates(location.latitude, location.longitude)) {
    return buildFallbackBundle(location);
  }

  const latitude = roundCoordinate(location.latitude);
  const longitude = roundCoordinate(location.longitude);
  const cacheKey = buildCoordinateCacheKey(latitude, longitude);

  const cached = weatherBundleCache.get(cacheKey);
  if (!options.forceRefresh && cached?.isFresh) {
    return {
      ...cached.value,
      location,
    };
  }

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
    `&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m,uv_index,is_day,visibility` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
    `&timezone=auto&forecast_days=7`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}` +
    `&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide`;

  try {
    const bundle = await dedupeInFlight(`weather:${cacheKey}`, async () => {
      const bffBase = getBffBaseUrl();
      let rawForecast: unknown;
      let rawAqi: unknown;

      if (bffBase) {
        const bffPayload = (await fetchJsonWithTimeout(
          `${bffBase}/api/v1/weather?lat=${latitude}&lon=${longitude}`,
          {
            signal: options.signal,
            retries: SECURITY_LIMITS.maxRetries,
          },
        )) as { forecast?: unknown; airQuality?: unknown };
        rawForecast = bffPayload?.forecast;
        rawAqi = bffPayload?.airQuality ?? {};
      } else {
        [rawForecast, rawAqi] = await Promise.all([
          fetchJsonWithTimeout(forecastUrl, {
            signal: options.signal,
            retries: SECURITY_LIMITS.maxRetries,
          }),
          fetchJsonWithTimeout(aqiUrl, {
            signal: options.signal,
          }).catch(() => ({})),
        ]);
      }

      const forecast = validateForecastResponse(rawForecast);
      const aqiRes = validateAirQualityResponse(rawAqi);

      const currentHourPrefix = forecast.current.time.slice(0, 13);
      const startIdx = Math.max(
        0,
        forecast.hourly.time.findIndex((t) => t.startsWith(currentHourPrefix)),
      );

      const hourly: HourlyForecastItem[] = forecast.hourly.time
        .slice(startIdx, startIdx + 24)
        .map((time, idx) => {
          const i = startIdx + idx;
          return {
            time,
            label: formatHourLabel(time, idx),
            temperature:
              forecast.hourly.temperature_2m[i] ??
              forecast.current.temperature_2m,
            apparentTemperature:
              forecast.hourly.apparent_temperature[i] ??
              forecast.current.apparent_temperature,
            precipitationProbability:
              forecast.hourly.precipitation_probability[i] ?? 0,
            weatherCode:
              forecast.hourly.weather_code[i] ?? forecast.current.weather_code,
            windSpeed:
              forecast.hourly.wind_speed_10m[i] ??
              forecast.current.wind_speed_10m,
            uvIndex: forecast.hourly.uv_index[i] ?? 0,
            isDay:
              (forecast.hourly.is_day[i] ?? forecast.current.is_day) === 1,
          };
        });

      const daily: DailyForecastItem[] = forecast.daily.time.map(
        (date, idx) => ({
          date,
          dayName: formatDayName(date, idx),
          weatherCode: forecast.daily.weather_code[idx] ?? 0,
          tempMax: forecast.daily.temperature_2m_max[idx] ?? 20,
          tempMin: forecast.daily.temperature_2m_min[idx] ?? 12,
          sunrise: forecast.daily.sunrise[idx] ?? `${date}T06:30`,
          sunset: forecast.daily.sunset[idx] ?? `${date}T18:30`,
          uvIndexMax: forecast.daily.uv_index_max[idx] ?? 5,
          precipitationSum: forecast.daily.precipitation_sum[idx] ?? 0,
          precipitationProbabilityMax:
            forecast.daily.precipitation_probability_max[idx] ?? 0,
          windSpeedMax: forecast.daily.wind_speed_10m_max[idx] ?? 15,
        }),
      );

      const airQuality: AirQualityData = {
        usAqi: Math.round(aqiRes.current?.us_aqi ?? 34),
        pm25: Number((aqiRes.current?.pm2_5 ?? 8.4).toFixed(1)),
        pm10: Number((aqiRes.current?.pm10 ?? 16.2).toFixed(1)),
        ozone: Math.round(aqiRes.current?.ozone ?? 42),
        no2: Math.round(aqiRes.current?.nitrogen_dioxide ?? 14),
      };

      const nextBundle: WeatherBundle = {
        location,
        current: {
          temperature: forecast.current.temperature_2m,
          apparentTemperature: forecast.current.apparent_temperature,
          humidity: forecast.current.relative_humidity_2m,
          isDay: forecast.current.is_day === 1,
          precipitation: forecast.current.precipitation,
          weatherCode: forecast.current.weather_code,
          cloudCover: forecast.current.cloud_cover,
          pressureMsl: forecast.current.pressure_msl,
          windSpeed: forecast.current.wind_speed_10m,
          windDirection: forecast.current.wind_direction_10m,
          windGusts: forecast.current.wind_gusts_10m,
          uvIndex: hourly[0]?.uvIndex ?? 4,
          visibilityMeters: forecast.hourly.visibility[startIdx] ?? 16000,
          time: forecast.current.time,
        },
        hourly,
        daily,
        airQuality,
        source: 'live',
        fetchedAt: new Date().toISOString(),
      };

      weatherBundleCache.set(cacheKey, nextBundle);
      return nextBundle;
    });

    return {
      ...bundle,
      location,
    };
  } catch (err) {
    if (isAbortError(err) && options.signal?.aborted) {
      throw err;
    }
    // Serve stale live cache if available before falling back to synthetic demo
    if (cached) {
      return {
        ...cached.value,
        location,
      };
    }
    return buildFallbackBundle(location);
  }
}

interface PresetProfile {
  temp: number;
  code: number;
  isDay: boolean;
  humidity: number;
  wind: number;
  gusts: number;
  uv: number;
  aqi: number;
  pressure: number;
}

const CITY_PROFILES: Record<string, PresetProfile> = {
  'san-francisco': {
    temp: 18,
    code: 2,
    isDay: true,
    humidity: 68,
    wind: 21,
    gusts: 34,
    uv: 6,
    aqi: 32,
    pressure: 1017,
  },
  tokyo: {
    temp: 23,
    code: 0,
    isDay: false,
    humidity: 54,
    wind: 14,
    gusts: 22,
    uv: 1,
    aqi: 44,
    pressure: 1021,
  },
  london: {
    temp: 13,
    code: 61,
    isDay: true,
    humidity: 82,
    wind: 24,
    gusts: 39,
    uv: 2,
    aqi: 28,
    pressure: 1006,
  },
  'new-york': {
    temp: 16,
    code: 1,
    isDay: true,
    humidity: 58,
    wind: 19,
    gusts: 29,
    uv: 5,
    aqi: 49,
    pressure: 1015,
  },
  dubai: {
    temp: 34,
    code: 0,
    isDay: true,
    humidity: 36,
    wind: 16,
    gusts: 25,
    uv: 9,
    aqi: 78,
    pressure: 1011,
  },
  reykjavik: {
    temp: -1,
    code: 73,
    isDay: false,
    humidity: 86,
    wind: 31,
    gusts: 48,
    uv: 0,
    aqi: 14,
    pressure: 998,
  },
};

export function buildFallbackBundle(location: CityLocation): WeatherBundle {
  const profile = CITY_PROFILES[location.id] ?? {
    temp: 21,
    code: 2,
    isDay: true,
    humidity: 60,
    wind: 15,
    gusts: 24,
    uv: 5,
    aqi: 38,
    pressure: 1014,
  };

  const today = new Date();
  const baseDate = today.toISOString().slice(0, 10);

  const hourly: HourlyForecastItem[] = Array.from({ length: 24 }, (_, idx) => {
    const hour = (today.getHours() + idx) % 24;
    const wave = Math.sin(((idx - 3) / 24) * Math.PI * 2) * 3.5;
    const iso = `${baseDate}T${String(hour).padStart(2, '0')}:00`;
    const isDayHour = hour >= 6 && hour <= 18;
    return {
      time: iso,
      label: formatHourLabel(iso, idx),
      temperature: Math.round(profile.temp + wave),
      apparentTemperature: Math.round(profile.temp + wave - 1),
      precipitationProbability:
        profile.code >= 60 ? 65 : profile.code >= 2 ? 20 : 5,
      weatherCode: idx % 5 === 0 ? profile.code : profile.code,
      windSpeed: Math.max(4, Math.round(profile.wind + (idx % 4) - 2)),
      uvIndex: isDayHour ? Math.max(1, profile.uv) : 0,
      isDay: isDayHour,
    };
  });

  const weekCodes = [profile.code, 1, 2, 61, 0, 2, 95];
  const daily: DailyForecastItem[] = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() + idx);
    const dateStr = d.toISOString().slice(0, 10);
    const offset = ((idx * 3) % 5) - 2;
    return {
      date: dateStr,
      dayName: formatDayName(dateStr, idx),
      weatherCode: weekCodes[idx] ?? profile.code,
      tempMax: Math.round(profile.temp + 4 + offset),
      tempMin: Math.round(profile.temp - 5 + offset),
      sunrise: `${dateStr}T06:42`,
      sunset: `${dateStr}T17:54`,
      uvIndexMax: Math.max(2, profile.uv + (idx % 2)),
      precipitationSum: weekCodes[idx] >= 60 ? 6.4 : 0.2,
      precipitationProbabilityMax: weekCodes[idx] >= 60 ? 75 : 15,
      windSpeedMax: profile.wind + 6,
    };
  });

  return {
    location,
    current: {
      temperature: profile.temp,
      apparentTemperature: profile.temp - 1,
      humidity: profile.humidity,
      isDay: profile.isDay,
      precipitation: profile.code >= 60 ? 1.8 : 0,
      weatherCode: profile.code,
      cloudCover: profile.code === 0 ? 10 : profile.code >= 60 ? 85 : 42,
      pressureMsl: profile.pressure,
      windSpeed: profile.wind,
      windDirection: 235,
      windGusts: profile.gusts,
      uvIndex: profile.uv,
      visibilityMeters: profile.code === 45 ? 2500 : 16000,
      time: `${baseDate}T${String(today.getHours()).padStart(2, '0')}:00`,
    },
    hourly,
    daily,
    airQuality: {
      usAqi: profile.aqi,
      pm25: Number((profile.aqi * 0.28).toFixed(1)),
      pm10: Number((profile.aqi * 0.52).toFixed(1)),
      ozone: 42,
      no2: 15,
    },
    source: 'fallback',
    fetchedAt: new Date().toISOString(),
  };
}
