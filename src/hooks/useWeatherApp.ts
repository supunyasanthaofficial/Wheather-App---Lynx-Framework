import { useCallback, useEffect, useMemo, useRef, useState } from '@lynx-js/react';

import { SECURITY_LIMITS } from '../config/security.js';
import {
  type AlertThresholds,
  DEFAULT_ALERT_THRESHOLDS,
  type ThemeMode,
  loadPreferences,
  savePreferences,
} from '../services/preferencesStorage.js';
import {
  PRESET_CITIES,
  detectCurrentLocation,
  fetchWeatherBundle,
} from '../services/weatherApi.js';
import type {
  CityLocation,
  TempUnit,
  WeatherBundle,
  WeatherTheme,
  WindUnit,
} from '../types/weather.js';
import {
  buildWeatherAdvisory,
  formatRelativeUpdateTime,
  getWeatherTheme,
} from '../utils/weatherCodes.js';

export const LIVE_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export function useWeatherApp(autoRefreshMs = LIVE_REFRESH_INTERVAL_MS) {
  const initialPrefsRef = useRef<ReturnType<typeof loadPreferences> | null>(
    null,
  );
  if (initialPrefsRef.current === null) {
    initialPrefsRef.current = loadPreferences();
  }
  const initialPrefs = initialPrefsRef.current;

  const [savedCities, setSavedCities] = useState<CityLocation[]>(
    () => initialPrefs.savedCities ?? PRESET_CITIES.slice(0, 4),
  );
  const [activeCity, setActiveCity] = useState<CityLocation>(() => {
    const cities = initialPrefs.savedCities ?? PRESET_CITIES.slice(0, 4);
    if (initialPrefs.activeCityId) {
      const matched = cities.find((c) => c.id === initialPrefs.activeCityId);
      if (matched) return matched;
    }
    return cities[0] ?? PRESET_CITIES[0];
  });
  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [locating, setLocating] = useState<boolean>(false);
  const [advisoryDismissed, setAdvisoryDismissed] = useState<boolean>(false);
  const [tempUnit, setTempUnit] = useState<TempUnit>(
    () => initialPrefs.tempUnit ?? 'C',
  );
  const [windUnit, setWindUnit] = useState<WindUnit>(
    () => initialPrefs.windUnit ?? 'kmh',
  );
  const [use24Hour, setUse24Hour] = useState<boolean>(
    () => initialPrefs.use24Hour ?? false,
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    () => initialPrefs.themeMode ?? 'auto',
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(
    () => initialPrefs.reducedMotion ?? false,
  );
  const [alertThresholds, setAlertThresholds] = useState<AlertThresholds>(
    () => initialPrefs.alertThresholds ?? DEFAULT_ALERT_THRESHOLDS,
  );

  const weatherAbortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);

  const loadCityWeather = useCallback(
    async (city: CityLocation, forceRefresh = false) => {
      weatherAbortRef.current?.abort();
      const controller =
        typeof AbortController !== 'undefined' ? new AbortController() : null;
      weatherAbortRef.current = controller;

      const seq = ++requestSeqRef.current;
      setLoading(true);
      setError(null);

      try {
        const next = await fetchWeatherBundle(city, {
          signal: controller?.signal,
          forceRefresh,
          strictLive: true,
        });
        if (seq === requestSeqRef.current && !controller?.signal.aborted) {
          setBundle(next);
          setError(null);
          setAdvisoryDismissed(false);
        }
      } catch (err) {
        if (!(err instanceof Error && err.name === 'AbortError')) {
          if (seq === requestSeqRef.current) {
            setBundle((prev) =>
              prev && prev.location.id === city.id ? prev : null,
            );
            setError(
              err instanceof Error && err.message
                ? err.message
                : 'Unable to reach live weather service',
            );
          }
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    return () => {
      weatherAbortRef.current?.abort();
    };
  }, []);

  const handleDetectLocation = useCallback(async () => {
    setLocating(true);
    try {
      const detected = await detectCurrentLocation();
      if (detected) {
        setActiveCity(detected);
        setSavedCities((prev) =>
          prev.some((c) => c.id === detected.id)
            ? prev
            : [detected, ...prev].slice(0, SECURITY_LIMITS.maxSavedCities),
        );
      }
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    void handleDetectLocation();
  }, [handleDetectLocation]);

  useEffect(() => {
    void loadCityWeather(activeCity, false);
  }, [activeCity, loadCityWeather]);

  // Automatic real-time background refresh polling
  useEffect(() => {
    if (autoRefreshMs <= 0) return;
    const interval = setInterval(() => {
      void loadCityWeather(activeCity, true);
    }, autoRefreshMs);
    return () => clearInterval(interval);
  }, [activeCity, autoRefreshMs, loadCityWeather]);

  useEffect(() => {
    savePreferences({
      tempUnit,
      windUnit,
      use24Hour,
      activeCityId: activeCity.id,
      savedCities,
      themeMode,
      reducedMotion,
      alertThresholds,
    });
  }, [
    tempUnit,
    windUnit,
    use24Hour,
    activeCity.id,
    savedCities,
    themeMode,
    reducedMotion,
    alertThresholds,
  ]);

  // Warm the cache for adjacent swipeable cities once the active city loads
  useEffect(() => {
    if (!bundle || savedCities.length <= 1) return;
    const idx = savedCities.findIndex((c) => c.id === activeCity.id);
    if (idx === -1) return;

    const nextCity = savedCities[(idx + 1) % savedCities.length];
    const prevCity =
      savedCities[(idx - 1 + savedCities.length) % savedCities.length];
    const targets =
      nextCity.id === prevCity.id ? [nextCity] : [nextCity, prevCity];

    for (const target of targets) {
      if (target.id !== activeCity.id) {
        void fetchWeatherBundle(target, { strictLive: true }).catch(
          () => undefined,
        );
      }
    }
  }, [bundle, activeCity.id, savedCities]);

  const handleSelectCity = useCallback((city: CityLocation) => {
    setActiveCity(city);
  }, []);

  const handleSwipeCity = useCallback(
    (direction: 'prev' | 'next') => {
      const ordered = savedCities.some((c) => c.id === activeCity.id)
        ? savedCities
        : [activeCity, ...savedCities];
      if (ordered.length <= 1) return;
      const currentIdx = ordered.findIndex((c) => c.id === activeCity.id);
      const delta = direction === 'next' ? 1 : -1;
      const nextIdx = (currentIdx + delta + ordered.length) % ordered.length;
      setActiveCity(ordered[nextIdx]);
    },
    [savedCities, activeCity],
  );

  const handleToggleSaveCity = useCallback((city: CityLocation) => {
    setSavedCities((prev) => {
      const exists = prev.some((c) => c.id === city.id);
      if (exists) {
        return prev.length > 1 ? prev.filter((c) => c.id !== city.id) : prev;
      }
      return [city, ...prev].slice(0, SECURITY_LIMITS.maxSavedCities);
    });
  }, []);

  const toggleTempUnit = useCallback(() => {
    setTempUnit((u) => (u === 'C' ? 'F' : 'C'));
  }, []);

  const toggleWindUnit = useCallback(() => {
    setWindUnit((w) => (w === 'kmh' ? 'mph' : 'kmh'));
  }, []);

  const toggleUse24Hour = useCallback(() => {
    setUse24Hour((prev) => !prev);
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const refreshWeather = useCallback(() => {
    void loadCityWeather(activeCity, true);
  }, [activeCity, loadCityWeather]);

  const dismissAdvisory = useCallback(() => {
    setAdvisoryDismissed(true);
  }, []);

  const theme: WeatherTheme = useMemo(
    () =>
      bundle
        ? getWeatherTheme(bundle.current.weatherCode, bundle.current.isDay)
        : 'clear-night',
    [bundle],
  );
  const advisory = useMemo(
    () =>
      bundle
        ? buildWeatherAdvisory(bundle.current, bundle.airQuality)
        : null,
    [bundle],
  );
  const today = bundle?.daily[0];
  const lastUpdatedText = bundle
    ? formatRelativeUpdateTime(bundle.fetchedAt)
    : null;

  const splashStatusText = locating
    ? 'Detecting your real location...'
    : loading
      ? `Syncing live weather for ${activeCity.name}...`
      : error
        ? 'Offline — tap to enter and retry'
        : 'Live telemetry ready';

  return {
    activeCity,
    savedCities,
    bundle,
    error,
    loading,
    locating,
    advisoryDismissed,
    tempUnit,
    windUnit,
    use24Hour,
    themeMode,
    reducedMotion,
    alertThresholds,
    theme,
    advisory,
    today,
    lastUpdatedText,
    splashStatusText,
    setThemeMode,
    toggleReducedMotion,
    setAlertThresholds,
    handleDetectLocation,
    handleSelectCity,
    handleSwipeCity,
    handleToggleSaveCity,
    toggleTempUnit,
    toggleWindUnit,
    toggleUse24Hour,
    refreshWeather,
    dismissAdvisory,
  };
}
