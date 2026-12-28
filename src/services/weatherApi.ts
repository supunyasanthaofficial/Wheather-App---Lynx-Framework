import {
  SECURITY_LIMITS,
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
  validateHistoricalArchiveResponse,
} from '../utils/apiValidation.js';
import { formatDayName, formatHourLabel } from '../utils/weatherFormatters.js';
import { PRESET_CITIES, buildFallbackBundle } from './fallbackWeather.js';
import { fetchJsonWithTimeout, isAbortError } from './httpClient.js';
import {
  buildCoordinateCacheKey,
  citySearchCache,
  dedupeInFlight,
  weatherBundleCache,
} from './weatherCache.js';

export { PRESET_CITIES, buildFallbackBundle } from './fallbackWeather.js';
export {
  fetchJsonWithTimeout,
  type FetchJsonOptions,
} from './httpClient.js';
export { detectCurrentLocation } from './locationService.js';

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
  /**
   * When true, never synthesize mock/fallback weather data on failure.
   * Serves stale cached real data if available, otherwise throws.
   */
  strictLive?: boolean;
}

export async function fetchWeatherBundle(
  location: CityLocation,
  options: FetchWeatherOptions = {},
): Promise<WeatherBundle> {
  if (!isValidCoordinates(location.latitude, location.longitude)) {
    if (options.strictLive) {
      throw new Error('Invalid city coordinates');
    }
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
    `&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen`;

  const lastYear = new Date();
  lastYear.setFullYear(lastYear.getFullYear() - 1);
  const lastYearIso = lastYear.toISOString().slice(0, 10);
  const historicalUrl =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${latitude}&longitude=${longitude}` +
    `&start_date=${lastYearIso}&end_date=${lastYearIso}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;

  try {
    const bundle = await dedupeInFlight(`weather:${cacheKey}`, async () => {
      const bffBase = getBffBaseUrl();
      let rawForecast: unknown;
      let rawAqi: unknown;
      let rawHistorical: unknown = null;

      if (bffBase) {
        const bffPayload = (await fetchJsonWithTimeout(
          `${bffBase}/api/v1/weather?lat=${latitude}&lon=${longitude}`,
          {
            signal: options.signal,
            retries: SECURITY_LIMITS.maxRetries,
          },
        )) as { forecast?: unknown; airQuality?: unknown; historical?: unknown };
        rawForecast = bffPayload?.forecast;
        rawAqi = bffPayload?.airQuality ?? {};
        rawHistorical = bffPayload?.historical ?? null;
      } else {
        [rawForecast, rawAqi, rawHistorical] = await Promise.all([
          fetchJsonWithTimeout(forecastUrl, {
            signal: options.signal,
            retries: SECURITY_LIMITS.maxRetries,
          }),
          fetchJsonWithTimeout(aqiUrl, {
            signal: options.signal,
          }).catch(() => ({})),
          fetchJsonWithTimeout(historicalUrl, {
            signal: options.signal,
          }).catch(() => null),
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

      const hasPollen =
        aqiRes.current?.alder_pollen !== undefined ||
        aqiRes.current?.birch_pollen !== undefined ||
        aqiRes.current?.grass_pollen !== undefined ||
        aqiRes.current?.mugwort_pollen !== undefined ||
        aqiRes.current?.olive_pollen !== undefined ||
        aqiRes.current?.ragweed_pollen !== undefined;

      const airQuality: AirQualityData = {
        usAqi: Math.round(aqiRes.current?.us_aqi ?? 34),
        pm25: Number((aqiRes.current?.pm2_5 ?? 8.4).toFixed(1)),
        pm10: Number((aqiRes.current?.pm10 ?? 16.2).toFixed(1)),
        ozone: Math.round(aqiRes.current?.ozone ?? 42),
        no2: Math.round(aqiRes.current?.nitrogen_dioxide ?? 14),
        ...(hasPollen
          ? {
              pollen: {
                alder: Math.round(aqiRes.current?.alder_pollen ?? 0),
                birch: Math.round(aqiRes.current?.birch_pollen ?? 0),
                grass: Math.round(aqiRes.current?.grass_pollen ?? 0),
                mugwort: Math.round(aqiRes.current?.mugwort_pollen ?? 0),
                olive: Math.round(aqiRes.current?.olive_pollen ?? 0),
                ragweed: Math.round(aqiRes.current?.ragweed_pollen ?? 0),
              },
            }
          : {}),
      };

      const historical = validateHistoricalArchiveResponse(rawHistorical) ?? undefined;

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
        ...(historical ? { historical } : {}),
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
    // Serve stale live cache if available before falling back
    if (cached) {
      return {
        ...cached.value,
        location,
        source: 'cached',
      };
    }
    if (options.strictLive) {
      throw err instanceof Error
        ? err
        : new Error('Unable to fetch real-time weather data');
    }
    return buildFallbackBundle(location);
  }
}
