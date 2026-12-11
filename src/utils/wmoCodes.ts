import type { WeatherTheme, WeatherVisualKind } from '../types/weather.js';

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

export function getWeatherVisual(
  code: number,
  isDay: boolean,
): WeatherVisualKind {
  const meta = getWeatherMeta(code);
  return isDay ? meta.visualDay : meta.visualNight;
}

export function getWeatherTheme(code: number, isDay: boolean): WeatherTheme {
  const meta = getWeatherMeta(code);
  return isDay ? meta.themeDay : meta.themeNight;
}
