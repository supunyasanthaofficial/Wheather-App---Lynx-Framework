import type {
  CityLocation,
  DailyForecastItem,
  HourlyForecastItem,
  WeatherBundle,
} from '../types/weather.js';
import { formatDayName, formatHourLabel } from '../utils/weatherFormatters.js';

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
      weatherCode: profile.code,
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
