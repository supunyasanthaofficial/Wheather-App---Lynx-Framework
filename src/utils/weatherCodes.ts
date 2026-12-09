import type {
  CurrentWeather,
  AirQualityData,
  TempUnit,
  WeatherAdvisory,
  WeatherTheme,
  WeatherVisualKind,
  WindUnit,
} from '../types/weather.js';

export interface WeatherCodeMeta {
  label: string;
  shortLabel: string;
  glyph: string;
  visualDay: WeatherVisualKind;
  visualNight: WeatherVisualKind;
  themeDay: WeatherTheme;
  themeNight: WeatherTheme;
}

const DEFAULT_META: WeatherCodeMeta = {
  label: 'Partly Cloudy',
  shortLabel: 'Cloudy',
  glyph: '⛅',
  visualDay: 'partly-cloudy-day',
  visualNight: 'partly-cloudy-night',
  themeDay: 'cloudy',
  themeNight: 'clear-night',
};

export const WMO_WEATHER_MAP: Record<number, WeatherCodeMeta> = {
  0: {
    label: 'Clear Sky',
    shortLabel: 'Clear',
    glyph: '☀️',
    visualDay: 'sun',
    visualNight: 'moon',
    themeDay: 'clear-day',
    themeNight: 'clear-night',
  },
  1: {
    label: 'Mainly Clear',
    shortLabel: 'Clear',
    glyph: '🌤️',
    visualDay: 'partly-cloudy-day',
    visualNight: 'partly-cloudy-night',
    themeDay: 'clear-day',
    themeNight: 'clear-night',
  },
  2: {
    label: 'Partly Cloudy',
    shortLabel: 'Partly',
    glyph: '⛅',
    visualDay: 'partly-cloudy-day',
    visualNight: 'partly-cloudy-night',
    themeDay: 'cloudy',
    themeNight: 'clear-night',
  },
  3: {
    label: 'Overcast',
    shortLabel: 'Overcast',
    glyph: '☁️',
    visualDay: 'cloud',
    visualNight: 'cloud',
    themeDay: 'cloudy',
    themeNight: 'cloudy',
  },
  45: {
    label: 'Foggy',
    shortLabel: 'Fog',
    glyph: '🌫️',
    visualDay: 'fog',
    visualNight: 'fog',
    themeDay: 'fog',
    themeNight: 'fog',
  },
  48: {
    label: 'Rime Fog',
    shortLabel: 'Fog',
    glyph: '🌫️',
    visualDay: 'fog',
    visualNight: 'fog',
    themeDay: 'fog',
    themeNight: 'fog',
  },
  51: {
    label: 'Light Drizzle',
    shortLabel: 'Drizzle',
    glyph: '🌦️',
    visualDay: 'rain',
    visualNight: 'rain',
    themeDay: 'rain',
    themeNight: 'rain',
  },
  53: {
    label: 'Moderate Drizzle',
    shortLabel: 'Drizzle',
    glyph: '🌦️',
    visualDay: 'rain',
    visualNight: 'rain',
    themeDay: 'rain',
    themeNight: 'rain',
  },
  55: {
    label: 'Dense Drizzle',
    shortLabel: 'Drizzle',
    glyph: '🌧️',
    visualDay: 'rain',
    visualNight: 'rain',
    themeDay: 'rain',
    themeNight: 'rain',
  },
  61: {
    label: 'Slight Rain',
    shortLabel: 'Rain',
    glyph: '🌧️',
    visualDay: 'rain',
    visualNight: 'rain',
    themeDay: 'rain',
    themeNight: 'rain',
  },
  63: {
    label: 'Moderate Rain',
    shortLabel: 'Rain',
    glyph: '🌧️',
    visualDay: 'rain',
    visualNight: 'rain',
    themeDay: 'rain',
    themeNight: 'rain',
  },
  65: {
    label: 'Heavy Rain',
    shortLabel: 'Heavy Rain',
    glyph: '🌧️',
    visualDay: 'rain',
    visualNight: 'rain',
    themeDay: 'rain',
    themeNight: 'rain',
  },
  71: {
    label: 'Slight Snow',
    shortLabel: 'Snow',
    glyph: '🌨️',
    visualDay: 'snow',
    visualNight: 'snow',
    themeDay: 'snow',
    themeNight: 'snow',
  },
  73: {
    label: 'Moderate Snow',
    shortLabel: 'Snow',
    glyph: '❄️',
    visualDay: 'snow',
    visualNight: 'snow',
    themeDay: 'snow',
    themeNight: 'snow',
  },
  75: {
    label: 'Heavy Snow',
    shortLabel: 'Heavy Snow',
    glyph: '❄️',
    visualDay: 'snow',
    visualNight: 'snow',
    themeDay: 'snow',
    themeNight: 'snow',
  },
  80: {
    label: 'Rain Showers',
    shortLabel: 'Showers',
    glyph: '🌦️',
    visualDay: 'rain',
    visualNight: 'rain',
    themeDay: 'rain',
    themeNight: 'rain',
  },
  81: {
    label: 'Moderate Showers',
    shortLabel: 'Showers',
    glyph: '🌧️',
    visualDay: 'rain',
    visualNight: 'rain',
    themeDay: 'rain',
    themeNight: 'rain',
  },
  82: {
    label: 'Violent Showers',
    shortLabel: 'Downpour',
    glyph: '⛈️',
    visualDay: 'storm',
    visualNight: 'storm',
    themeDay: 'storm',
    themeNight: 'storm',
  },
  95: {
    label: 'Thunderstorm',
    shortLabel: 'Storm',
    glyph: '⛈️',
    visualDay: 'storm',
    visualNight: 'storm',
    themeDay: 'storm',
    themeNight: 'storm',
  },
  96: {
    label: 'Storm with Hail',
    shortLabel: 'Hail Storm',
    glyph: '⛈️',
    visualDay: 'storm',
    visualNight: 'storm',
    themeDay: 'storm',
    themeNight: 'storm',
  },
  99: {
    label: 'Severe Thunderstorm',
    shortLabel: 'Severe',
    glyph: '🌩️',
    visualDay: 'storm',
    visualNight: 'storm',
    themeDay: 'storm',
    themeNight: 'storm',
  },
};

export function getWeatherMeta(code: number): WeatherCodeMeta {
  return WMO_WEATHER_MAP[code] ?? DEFAULT_META;
}

export function getWeatherVisual(code: number, isDay: boolean): WeatherVisualKind {
  const meta = getWeatherMeta(code);
  return isDay ? meta.visualDay : meta.visualNight;
}

export function getWeatherTheme(code: number, isDay: boolean): WeatherTheme {
  const meta = getWeatherMeta(code);
  return isDay ? meta.themeDay : meta.themeNight;
}

export function formatTemp(celsius: number, unit: TempUnit): string {
  const value = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(value)}°`;
}

export function convertTempNumber(celsius: number, unit: TempUnit): number {
  return unit === 'F' ? Math.round((celsius * 9) / 5 + 32) : Math.round(celsius);
}

export function formatWind(kmh: number, unit: WindUnit): string {
  if (unit === 'mph') {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

export function getCompassDirection(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function getAqiInfo(aqi: number): {
  label: string;
  color: string;
  advice: string;
  percent: number;
} {
  const clamped = Math.max(0, Math.min(300, aqi));
  const percent = Math.min(100, Math.round((clamped / 250) * 100));

  if (aqi <= 50) {
    return {
      label: 'Good',
      color: '#34d399',
      advice: 'Clean air. Ideal for outdoor activities.',
      percent,
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      color: '#fbbf24',
      advice: 'Acceptable air quality for most people.',
      percent,
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitive',
      color: '#fb923c',
      advice: 'Sensitive groups should limit prolonged exertion.',
      percent,
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      color: '#f87171',
      advice: 'Reduce strenuous outdoor exercise.',
      percent,
    };
  }
  return {
    label: 'Very Unhealthy',
    color: '#c084fc',
    advice: 'Avoid outdoor exertion; keep windows closed.',
    percent,
  };
}

export function getUvInfo(uv: number): {
  label: string;
  color: string;
  advice: string;
  percent: number;
} {
  const percent = Math.min(100, Math.round((uv / 11) * 100));
  if (uv < 3) {
    return {
      label: 'Low',
      color: '#34d399',
      advice: 'Minimal sun protection needed.',
      percent,
    };
  }
  if (uv < 6) {
    return {
      label: 'Moderate',
      color: '#fbbf24',
      advice: 'Wear sunglasses and SPF 30+ at midday.',
      percent,
    };
  }
  if (uv < 8) {
    return {
      label: 'High',
      color: '#fb923c',
      advice: 'Seek shade between 11 AM and 4 PM.',
      percent,
    };
  }
  if (uv < 11) {
    return {
      label: 'Very High',
      color: '#f87171',
      advice: 'Extra protection required; skin burns quickly.',
      percent,
    };
  }
  return {
    label: 'Extreme',
    color: '#e879f9',
    advice: 'Avoid direct sun exposure.',
    percent,
  };
}

export function computeDewPoint(tempC: number, humidity: number): number {
  return Math.round(tempC - (100 - humidity) / 5);
}

export function formatHourLabel(isoTime: string, index: number): string {
  if (index === 0) return 'Now';
  const match = isoTime.match(/T(\d{2}):/);
  if (!match) return isoTime;
  const hour24 = Number(match[1]);
  if (hour24 === 0) return '12 AM';
  if (hour24 === 12) return '12 PM';
  return hour24 > 12 ? `${hour24 - 12} PM` : `${hour24} AM`;
}

export function formatDayName(isoDate: string, index: number): string {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatClockTime(isoDateTime: string): string {
  const match = isoDateTime.match(/T(\d{2}):(\d{2})/);
  if (!match) return '--:--';
  const hour24 = Number(match[1]);
  const min = match[2];
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${min} ${suffix}`;
}

export function formatZonedTime(
  date: Date,
  timeZone?: string,
  use24Hour = false,
): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || undefined,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: !use24Hour,
    }).format(date);
  } catch {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: !use24Hour,
    });
  }
}

export function formatZonedDate(date: Date, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || undefined,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }
}

export function isZonedDaytime(date: Date, timeZone?: string): boolean {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || undefined,
      hour: '2-digit',
      hour12: false,
    }).format(date);
    const hour = Number(hourStr);
    return hour >= 6 && hour < 19;
  } catch {
    const hour = date.getHours();
    return hour >= 6 && hour < 19;
  }
}

export function buildWeatherAdvisory(
  current: CurrentWeather,
  airQuality: AirQualityData,
): WeatherAdvisory | null {
  if (current.weatherCode >= 95) {
    return {
      level: 'alert',
      title: 'Thunderstorm Advisory',
      message: 'Active storm cells detected. Stay indoors and avoid open areas.',
    };
  }
  if (current.windGusts >= 55 || current.windSpeed >= 42) {
    return {
      level: 'warning',
      title: 'High Wind Advisory',
      message: `Strong gusts up to ${Math.round(current.windGusts)} km/h expected.`,
    };
  }
  if (airQuality.usAqi > 150) {
    return {
      level: 'warning',
      title: 'Air Quality Alert',
      message: `US AQI is ${Math.round(airQuality.usAqi)}. Limit prolonged outdoor activity.`,
    };
  }
  if (current.uvIndex >= 8) {
    return {
      level: 'warning',
      title: 'High UV Exposure',
      message: `UV Index at ${Math.round(current.uvIndex)}. Use SPF 30+ and protective eyewear.`,
    };
  }
  if (current.temperature <= 0) {
    return {
      level: 'info',
      title: 'Freeze Watch',
      message: 'Sub-zero temperatures. Watch for icy surfaces outdoors.',
    };
  }
  return null;
}
