import { useCallback, useEffect, useMemo, useRef, useState } from '@lynx-js/react';

import { SECURITY_LIMITS } from '../config/security.js';
import {
  PRESET_CITIES,
  buildFallbackBundle,
  detectCurrentLocation,
  fetchWeatherBundle,
} from '../services/weatherApi.js';
import type {
  CityLocation,
  TempUnit,
  WeatherBundle,
  WindUnit,
} from '../types/weather.js';
import {
  buildWeatherAdvisory,
  getWeatherTheme,
} from '../utils/weatherCodes.js';

export function useWeatherApp() {
  const [activeCity, setActiveCity] = useState<CityLocation>(PRESET_CITIES[0]);
  const [savedCities, setSavedCities] = useState<CityLocation[]>(
    PRESET_CITIES.slice(0, 4),
  );
  const [bundle, setBundle] = useState<WeatherBundle>(() =>
    buildFallbackBundle(PRESET_CITIES[0]),
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [locating, setLocating] = useState<boolean>(false);
  const [advisoryDismissed, setAdvisoryDismissed] = useState<boolean>(false);
  const [tempUnit, setTempUnit] = useState<TempUnit>('C');
  const [windUnit, setWindUnit] = useState<WindUnit>('kmh');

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
      try {
        const next = await fetchWeatherBundle(city, {
          signal: controller?.signal,
          forceRefresh,
        });
        if (seq === requestSeqRef.current && !controller?.signal.aborted) {
          setBundle(next);
          setAdvisoryDismissed(false);
        }
      } catch (err) {
        if (!(err instanceof Error && err.name === 'AbortError')) {
          if (seq === requestSeqRef.current) {
            setBundle(buildFallbackBundle(city));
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

  const handleSelectCity = useCallback((city: CityLocation) => {
    setActiveCity(city);
  }, []);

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

  const refreshWeather = useCallback(() => {
    void loadCityWeather(activeCity, true);
  }, [activeCity, loadCityWeather]);

  const dismissAdvisory = useCallback(() => {
    setAdvisoryDismissed(true);
  }, []);

  const theme = useMemo(
    () => getWeatherTheme(bundle.current.weatherCode, bundle.current.isDay),
    [bundle.current.weatherCode, bundle.current.isDay],
  );
  const advisory = useMemo(
    () => buildWeatherAdvisory(bundle.current, bundle.airQuality),
    [bundle.current, bundle.airQuality],
  );
  const today = bundle.daily[0];

  const splashStatusText = locating
    ? 'Detecting your real location...'
    : loading
      ? `Syncing live weather for ${activeCity.name}...`
      : 'Ready';

  return {
    activeCity,
    savedCities,
    bundle,
    loading,
    locating,
    advisoryDismissed,
    tempUnit,
    windUnit,
    theme,
    advisory,
    today,
    splashStatusText,
    handleDetectLocation,
    handleSelectCity,
    handleToggleSaveCity,
    toggleTempUnit,
    toggleWindUnit,
    refreshWeather,
    dismissAdvisory,
  };
}
