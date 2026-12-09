import { useCallback, useEffect, useState } from '@lynx-js/react';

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
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const ticker = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  const loadCityWeather = useCallback(async (city: CityLocation) => {
    setLoading(true);
    try {
      const next = await fetchWeatherBundle(city);
      setBundle(next);
      setAdvisoryDismissed(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDetectLocation = useCallback(async () => {
    setLocating(true);
    try {
      const detected = await detectCurrentLocation();
      if (detected) {
        setActiveCity(detected);
        setSavedCities((prev) =>
          prev.some((c) => c.id === detected.id) ? prev : [detected, ...prev],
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
    void loadCityWeather(activeCity);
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
      return [city, ...prev];
    });
  }, []);

  const toggleTempUnit = useCallback(() => {
    setTempUnit((u) => (u === 'C' ? 'F' : 'C'));
  }, []);

  const toggleWindUnit = useCallback(() => {
    setWindUnit((w) => (w === 'kmh' ? 'mph' : 'kmh'));
  }, []);

  const refreshWeather = useCallback(() => {
    void loadCityWeather(activeCity);
  }, [activeCity, loadCityWeather]);

  const dismissAdvisory = useCallback(() => {
    setAdvisoryDismissed(true);
  }, []);

  const theme = getWeatherTheme(
    bundle.current.weatherCode,
    bundle.current.isDay,
  );
  const advisory = buildWeatherAdvisory(bundle.current, bundle.airQuality);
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
    now,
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
