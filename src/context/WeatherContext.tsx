import { type ReactNode, createContext, useContext } from '@lynx-js/react';

import { useWeatherApp } from '../hooks/useWeatherApp.js';

export type WeatherContextValue = ReturnType<typeof useWeatherApp>;

const WeatherContext = createContext<WeatherContextValue | null>(null);

export function WeatherProvider({ children }: { children: ReactNode }) {
  const weather = useWeatherApp();
  return (
    <WeatherContext.Provider value={weather}>
      {children}
    </WeatherContext.Provider>
  );
}

export function useWeather(): WeatherContextValue {
  const ctx = useContext(WeatherContext);
  if (!ctx) {
    throw new Error('useWeather must be used inside a WeatherProvider');
  }
  return ctx;
}
