import type {
  AirQualityData,
  CityLocation,
  DailyForecastItem,
  HourlyForecastItem,
  WeatherBundle,
} from '../types/weather.js';
import { formatDayName, formatHourLabel } from '../utils/weatherCodes.js';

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

const REQUEST_TIMEOUT_MS = 6500;

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    : null;

  try {
    const response = await fetch(
      url,
      controller ? { signal: controller.signal } : undefined,
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

interface OpenMeteoForecastResponse {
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

interface OpenMeteoAirQualityResponse {
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    ozone?: number;
    nitrogen_dioxide?: number;
  };
}

interface OpenMeteoGeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    country: string;
    admin1?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  }>;
}

interface IpWhoIsResponse {
  success?: boolean;
  city?: string;
  region?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  timezone?: {
    id?: string;
  };
}

interface ReverseGeocodeResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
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
    const coords = await getBrowserPosition();
    let name = 'Current Location';
    let country = 'Local GPS';
    let admin1: string | undefined;

    try {
      const geo = await fetchJsonWithTimeout<ReverseGeocodeResponse>(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=en`,
      );
      name = geo.city || geo.locality || name;
      country = geo.countryName || country;
      admin1 = geo.principalSubdivision;
    } catch {
      // Keep coordinate-based fallback label
    }

    return {
      id: `gps-${coords.latitude.toFixed(2)}-${coords.longitude.toFixed(2)}`,
      name,
      country,
      admin1,
      latitude: coords.latitude,
      longitude: coords.longitude,
    };
  } catch {
    try {
      const ipData = await fetchJsonWithTimeout<IpWhoIsResponse>(
        'https://ipwho.is/',
      );
      if (
        ipData.success &&
        typeof ipData.latitude === 'number' &&
        typeof ipData.longitude === 'number'
      ) {
        return {
          id: `ip-${ipData.latitude.toFixed(2)}-${ipData.longitude.toFixed(2)}`,
          name: ipData.city || 'My Location',
          country: ipData.country || 'Detected',
          admin1: ipData.region,
          latitude: ipData.latitude,
          longitude: ipData.longitude,
          timezone: ipData.timezone?.id,
        };
      }
    } catch {
      // Network unavailable
    }
    return null;
  }
}

export async function searchCities(query: string): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return PRESET_CITIES;
  }

  const localMatches = PRESET_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(trimmed.toLowerCase()) ||
      c.country.toLowerCase().includes(trimmed.toLowerCase()),
  );

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed,
    )}&count=6&language=en&format=json`;
    const data = await fetchJsonWithTimeout<OpenMeteoGeocodingResponse>(url);
    const results = (data.results ?? []).map((item) => ({
      id: `${item.id}-${item.latitude.toFixed(2)}`,
      name: item.name,
      country: item.country,
      admin1: item.admin1,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone,
    }));
    return results.length > 0 ? results : localMatches;
  } catch {
    return localMatches;
  }
}

export async function fetchWeatherBundle(
  location: CityLocation,
): Promise<WeatherBundle> {
  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
    `&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m,uv_index,is_day,visibility` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
    `&timezone=auto&forecast_days=7`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide`;

  try {
    const [forecast, aqiRes] = await Promise.all([
      fetchJsonWithTimeout<OpenMeteoForecastResponse>(forecastUrl),
      fetchJsonWithTimeout<OpenMeteoAirQualityResponse>(aqiUrl).catch(
        () => ({ current: undefined }) as OpenMeteoAirQualityResponse,
      ),
    ]);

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
          temperature: forecast.hourly.temperature_2m[i] ?? forecast.current.temperature_2m,
          apparentTemperature:
            forecast.hourly.apparent_temperature[i] ??
            forecast.current.apparent_temperature,
          precipitationProbability:
            forecast.hourly.precipitation_probability[i] ?? 0,
          weatherCode:
            forecast.hourly.weather_code[i] ?? forecast.current.weather_code,
          windSpeed:
            forecast.hourly.wind_speed_10m[i] ?? forecast.current.wind_speed_10m,
          uvIndex: forecast.hourly.uv_index[i] ?? 0,
          isDay: (forecast.hourly.is_day[i] ?? forecast.current.is_day) === 1,
        };
      });

    const daily: DailyForecastItem[] = forecast.daily.time.map((date, idx) => ({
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
    }));

    const airQuality: AirQualityData = {
      usAqi: Math.round(aqiRes.current?.us_aqi ?? 34),
      pm25: Number((aqiRes.current?.pm2_5 ?? 8.4).toFixed(1)),
      pm10: Number((aqiRes.current?.pm10 ?? 16.2).toFixed(1)),
      ozone: Math.round(aqiRes.current?.ozone ?? 42),
      no2: Math.round(aqiRes.current?.nitrogen_dioxide ?? 14),
    };

    return {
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
  } catch {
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
