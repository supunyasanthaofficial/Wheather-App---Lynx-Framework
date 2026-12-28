import { isValidCoordinates, sanitizeDisplayText } from '../config/security.js';

export interface ValidatedOpenMeteoForecast {
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    pressure_msl: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature: number[];
    precipitation_probability: number[];
    weather_code: number[];
    wind_speed_10m: number[];
    uv_index: number[];
    is_day: number[];
    visibility: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
  };
}

export interface ValidatedAirQuality {
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    ozone?: number;
    nitrogen_dioxide?: number;
  };
}

export interface ValidatedGeocodingItem {
  id: number;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface ValidatedReverseGeocode {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

export interface ValidatedIpLocation {
  city?: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNum(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => isFiniteNum(item));
}

export function validateForecastResponse(
  raw: unknown,
): ValidatedOpenMeteoForecast {
  if (!isRecord(raw)) {
    throw new Error('Invalid forecast payload');
  }

  const { current, hourly, daily } = raw;
  if (!isRecord(current) || !isRecord(hourly) || !isRecord(daily)) {
    throw new Error('Missing forecast sections');
  }

  const requiredCurrentNums = [
    'temperature_2m',
    'relative_humidity_2m',
    'apparent_temperature',
    'is_day',
    'precipitation',
    'weather_code',
    'cloud_cover',
    'pressure_msl',
    'wind_speed_10m',
    'wind_direction_10m',
    'wind_gusts_10m',
  ] as const;

  if (typeof current.time !== 'string' || !current.time) {
    throw new Error('Invalid current.time');
  }
  for (const key of requiredCurrentNums) {
    if (!isFiniteNum(current[key])) {
      throw new Error(`Invalid current.${key}`);
    }
  }

  if (
    !isStringArray(hourly.time) ||
    hourly.time.length === 0 ||
    !isNumberArray(hourly.temperature_2m) ||
    !isNumberArray(hourly.apparent_temperature) ||
    !isNumberArray(hourly.precipitation_probability) ||
    !isNumberArray(hourly.weather_code) ||
    !isNumberArray(hourly.wind_speed_10m) ||
    !isNumberArray(hourly.uv_index) ||
    !isNumberArray(hourly.is_day) ||
    !isNumberArray(hourly.visibility)
  ) {
    throw new Error('Invalid hourly forecast arrays');
  }

  if (
    !isStringArray(daily.time) ||
    daily.time.length === 0 ||
    !isNumberArray(daily.weather_code) ||
    !isNumberArray(daily.temperature_2m_max) ||
    !isNumberArray(daily.temperature_2m_min) ||
    !isStringArray(daily.sunrise) ||
    !isStringArray(daily.sunset) ||
    !isNumberArray(daily.uv_index_max) ||
    !isNumberArray(daily.precipitation_sum) ||
    !isNumberArray(daily.precipitation_probability_max) ||
    !isNumberArray(daily.wind_speed_10m_max)
  ) {
    throw new Error('Invalid daily forecast arrays');
  }

  return raw as unknown as ValidatedOpenMeteoForecast;
}

export function validateAirQualityResponse(raw: unknown): ValidatedAirQuality & {
  current?: {
    alder_pollen?: number;
    birch_pollen?: number;
    grass_pollen?: number;
    mugwort_pollen?: number;
    olive_pollen?: number;
    ragweed_pollen?: number;
  };
} {
  if (!isRecord(raw) || !isRecord(raw.current)) {
    return {};
  }
  const c = raw.current;
  return {
    current: {
      us_aqi: isFiniteNum(c.us_aqi) ? c.us_aqi : undefined,
      pm2_5: isFiniteNum(c.pm2_5) ? c.pm2_5 : undefined,
      pm10: isFiniteNum(c.pm10) ? c.pm10 : undefined,
      ozone: isFiniteNum(c.ozone) ? c.ozone : undefined,
      nitrogen_dioxide: isFiniteNum(c.nitrogen_dioxide)
        ? c.nitrogen_dioxide
        : undefined,
      alder_pollen: isFiniteNum(c.alder_pollen) ? c.alder_pollen : undefined,
      birch_pollen: isFiniteNum(c.birch_pollen) ? c.birch_pollen : undefined,
      grass_pollen: isFiniteNum(c.grass_pollen) ? c.grass_pollen : undefined,
      mugwort_pollen: isFiniteNum(c.mugwort_pollen)
        ? c.mugwort_pollen
        : undefined,
      olive_pollen: isFiniteNum(c.olive_pollen) ? c.olive_pollen : undefined,
      ragweed_pollen: isFiniteNum(c.ragweed_pollen)
        ? c.ragweed_pollen
        : undefined,
    },
  };
}

export function validateHistoricalArchiveResponse(raw: unknown): {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationSum: number;
} | null {
  if (!isRecord(raw) || !isRecord(raw.daily)) {
    return null;
  }
  const d = raw.daily;
  if (
    !isStringArray(d.time) ||
    d.time.length === 0 ||
    !isNumberArray(d.weather_code) ||
    !isNumberArray(d.temperature_2m_max) ||
    !isNumberArray(d.temperature_2m_min) ||
    !isNumberArray(d.precipitation_sum)
  ) {
    return null;
  }
  return {
    date: d.time[0],
    weatherCode: d.weather_code[0],
    tempMax: d.temperature_2m_max[0],
    tempMin: d.temperature_2m_min[0],
    precipitationSum: d.precipitation_sum[0],
  };
}

export function validateGeocodingResponse(
  raw: unknown,
): ValidatedGeocodingItem[] {
  if (!isRecord(raw) || !Array.isArray(raw.results)) {
    return [];
  }

  const valid: ValidatedGeocodingItem[] = [];
  for (const item of raw.results) {
    if (!isRecord(item)) continue;
    if (
      !isFiniteNum(item.id) ||
      !isFiniteNum(item.latitude) ||
      !isFiniteNum(item.longitude) ||
      !isValidCoordinates(item.latitude, item.longitude)
    ) {
      continue;
    }
    const name = sanitizeDisplayText(item.name, '');
    const country = sanitizeDisplayText(item.country, '');
    if (!name || !country) continue;

    valid.push({
      id: item.id,
      name,
      country,
      admin1:
        typeof item.admin1 === 'string'
          ? sanitizeDisplayText(item.admin1, '') || undefined
          : undefined,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone:
        typeof item.timezone === 'string'
          ? sanitizeDisplayText(item.timezone, '', 60) || undefined
          : undefined,
    });
  }
  return valid;
}

export function validateReverseGeocodeResponse(
  raw: unknown,
): ValidatedReverseGeocode {
  if (!isRecord(raw)) return {};
  return {
    city: sanitizeDisplayText(raw.city, '') || undefined,
    locality: sanitizeDisplayText(raw.locality, '') || undefined,
    principalSubdivision:
      sanitizeDisplayText(raw.principalSubdivision, '') || undefined,
    countryName: sanitizeDisplayText(raw.countryName, '') || undefined,
  };
}

export function validateIpWhoIsResponse(
  raw: unknown,
): ValidatedIpLocation | null {
  if (!isRecord(raw) || raw.success !== true) {
    return null;
  }
  if (
    !isFiniteNum(raw.latitude) ||
    !isFiniteNum(raw.longitude) ||
    !isValidCoordinates(raw.latitude, raw.longitude)
  ) {
    return null;
  }
  const tzObj = isRecord(raw.timezone) ? raw.timezone : null;
  return {
    city: sanitizeDisplayText(raw.city, '') || undefined,
    region: sanitizeDisplayText(raw.region, '') || undefined,
    country: sanitizeDisplayText(raw.country, '') || undefined,
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone:
      tzObj && typeof tzObj.id === 'string'
        ? sanitizeDisplayText(tzObj.id, '', 60) || undefined
        : undefined,
  };
}
