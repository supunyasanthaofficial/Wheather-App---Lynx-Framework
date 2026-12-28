import { SECURITY_LIMITS, isValidCoordinates } from '../config/security.js';
import type { CityLocation, TempUnit, WindUnit } from '../types/weather.js';

const STORAGE_KEY = 'lynx_weather_preferences_v1';

export type ThemeMode = 'auto' | 'day' | 'night' | 'high-contrast';

export interface AlertThresholds {
  rainProbability: number;
  uvIndex: number;
  aqi: number;
}

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = {
  rainProbability: 60,
  uvIndex: 7,
  aqi: 100,
};

export interface UserPreferences {
  tempUnit: TempUnit;
  windUnit: WindUnit;
  use24Hour: boolean;
  activeCityId: string | null;
  savedCities: CityLocation[];
  themeMode?: ThemeMode;
  reducedMotion?: boolean;
  alertThresholds?: AlertThresholds;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryFallback = new Map<string, string>();

function getStorageBackend(): StorageLike {
  // 1. Lynx NativeLocalStorageModule if bridged on native host
  const nativeModules = (
    globalThis as unknown as {
      NativeModules?: {
        NativeLocalStorageModule?: {
          getStorageItem?: (key: string) => string | null;
          setStorageItem?: (key: string, value: string) => void;
          clearStorage?: () => void;
        };
      };
    }
  ).NativeModules;

  const nativeStorage = nativeModules?.NativeLocalStorageModule;
  if (
    nativeStorage &&
    typeof nativeStorage.getStorageItem === 'function' &&
    typeof nativeStorage.setStorageItem === 'function'
  ) {
    return {
      getItem: (key) => nativeStorage.getStorageItem?.(key) ?? null,
      setItem: (key, value) => {
        nativeStorage.setStorageItem?.(key, value);
      },
      removeItem: (key) => {
        nativeStorage.setStorageItem?.(key, '');
      },
    };
  }

  // 2. Standard localStorage (web preview / test environments)
  try {
    const ls = (globalThis as unknown as { localStorage?: StorageLike })
      .localStorage;
    if (
      ls &&
      typeof ls.getItem === 'function' &&
      typeof ls.setItem === 'function'
    ) {
      return ls;
    }
  } catch {
    // Ignore restricted storage access
  }

  // 3. Safe in-memory fallback
  return {
    getItem: (key) => memoryFallback.get(key) ?? null,
    setItem: (key, value) => {
      memoryFallback.set(key, value);
    },
    removeItem: (key) => {
      memoryFallback.delete(key);
    },
  };
}

function isValidCity(raw: unknown): raw is CityLocation {
  if (!raw || typeof raw !== 'object') return false;
  const c = raw as Record<string, unknown>;
  if (
    typeof c.id !== 'string' ||
    c.id.length === 0 ||
    c.id.length > 80 ||
    typeof c.name !== 'string' ||
    c.name.length === 0 ||
    c.name.length > 80 ||
    typeof c.country !== 'string' ||
    c.country.length > 80 ||
    typeof c.latitude !== 'number' ||
    typeof c.longitude !== 'number'
  ) {
    return false;
  }
  if (!isValidCoordinates(c.latitude, c.longitude)) {
    return false;
  }
  if (c.admin1 !== undefined && typeof c.admin1 !== 'string') return false;
  if (c.timezone !== undefined && typeof c.timezone !== 'string') return false;
  return true;
}

export function loadPreferences(): Partial<UserPreferences> {
  try {
    const raw = getStorageBackend().getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};

    const result: Partial<UserPreferences> = {};

    if (parsed.tempUnit === 'C' || parsed.tempUnit === 'F') {
      result.tempUnit = parsed.tempUnit;
    }
    if (parsed.windUnit === 'kmh' || parsed.windUnit === 'mph') {
      result.windUnit = parsed.windUnit;
    }
    if (typeof parsed.use24Hour === 'boolean') {
      result.use24Hour = parsed.use24Hour;
    }
    if (typeof parsed.activeCityId === 'string' && parsed.activeCityId.length > 0) {
      result.activeCityId = parsed.activeCityId;
    }
    if (Array.isArray(parsed.savedCities)) {
      const validCities = parsed.savedCities
        .filter(isValidCity)
        .slice(0, SECURITY_LIMITS.maxSavedCities);
      if (validCities.length > 0) {
        result.savedCities = validCities;
      }
    }
    if (
      parsed.themeMode === 'auto' ||
      parsed.themeMode === 'day' ||
      parsed.themeMode === 'night' ||
      parsed.themeMode === 'high-contrast'
    ) {
      result.themeMode = parsed.themeMode;
    }
    if (typeof parsed.reducedMotion === 'boolean') {
      result.reducedMotion = parsed.reducedMotion;
    }
    if (parsed.alertThresholds && typeof parsed.alertThresholds === 'object') {
      const t = parsed.alertThresholds as Record<string, unknown>;
      result.alertThresholds = {
        rainProbability:
          typeof t.rainProbability === 'number' &&
          t.rainProbability >= 10 &&
          t.rainProbability <= 100
            ? Math.round(t.rainProbability)
            : DEFAULT_ALERT_THRESHOLDS.rainProbability,
        uvIndex:
          typeof t.uvIndex === 'number' && t.uvIndex >= 1 && t.uvIndex <= 15
            ? Math.round(t.uvIndex)
            : DEFAULT_ALERT_THRESHOLDS.uvIndex,
        aqi:
          typeof t.aqi === 'number' && t.aqi >= 25 && t.aqi <= 300
            ? Math.round(t.aqi)
            : DEFAULT_ALERT_THRESHOLDS.aqi,
      };
    }

    return result;
  } catch {
    return {};
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    const sanitized: UserPreferences = {
      tempUnit: prefs.tempUnit === 'F' ? 'F' : 'C',
      windUnit: prefs.windUnit === 'mph' ? 'mph' : 'kmh',
      use24Hour: Boolean(prefs.use24Hour),
      activeCityId: prefs.activeCityId,
      savedCities: prefs.savedCities
        .filter(isValidCity)
        .slice(0, SECURITY_LIMITS.maxSavedCities),
      ...(prefs.themeMode ? { themeMode: prefs.themeMode } : {}),
      ...(typeof prefs.reducedMotion === 'boolean'
        ? { reducedMotion: prefs.reducedMotion }
        : {}),
      ...(prefs.alertThresholds
        ? { alertThresholds: prefs.alertThresholds }
        : {}),
    };
    getStorageBackend().setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or serialization errors
  }
}

export function clearPreferences(): void {
  try {
    getStorageBackend().removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors
  }
  memoryFallback.clear();
}
