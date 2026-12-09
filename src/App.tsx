import { type ReactNode, useEffect } from '@lynx-js/react';
import {
  MemoryRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router';

import './App.css';
import { AdvisoryBanner } from './components/AdvisoryBanner.js';
import { AppShell, type AppRoutePath } from './components/AppShell.js';
import { CitySearchModal } from './components/CitySearchModal.js';
import { DailyForecast } from './components/DailyForecast.js';
import { HeroCard3D } from './components/HeroCard3D.js';
import { HourlyForecast } from './components/HourlyForecast.js';
import { MetricsGrid3D } from './components/MetricsGrid3D.js';
import { SplashScreen3D } from './components/SplashScreen3D.js';
import { WorldClock3D } from './components/WorldClock3D.js';
import { useWeatherApp } from './hooks/useWeatherApp.js';

export type { AppRoutePath };

export interface AppProps {
  splashDurationMs?: number;
  initialRoute?: AppRoutePath;
}

export function App({ splashDurationMs = 1800, initialRoute }: AppProps) {
  const startPath: AppRoutePath =
    initialRoute ?? (splashDurationMs > 0 ? '/splash' : '/');

  return (
    <MemoryRouter initialEntries={[startPath]}>
      <AppRoutes splashDurationMs={splashDurationMs} />
    </MemoryRouter>
  );
}

function AppRoutes({ splashDurationMs }: { splashDurationMs: number }) {
  const navigate = useNavigate();
  const location = useLocation();
  const weather = useWeatherApp();

  useEffect(() => {
    if (location.pathname !== '/splash' || splashDurationMs <= 0) return;
    const timer = setTimeout(() => {
      navigate('/', { replace: true });
    }, splashDurationMs);
    return () => clearTimeout(timer);
  }, [location.pathname, splashDurationMs, navigate]);

  const withShell = (content: ReactNode) => (
    <AppShell
      theme={weather.theme}
      bundle={weather.bundle}
      activeCity={weather.activeCity}
      savedCities={weather.savedCities}
      loading={weather.loading}
      locating={weather.locating}
      tempUnit={weather.tempUnit}
      windUnit={weather.windUnit}
      onSelectCity={weather.handleSelectCity}
      onDetectLocation={() => void weather.handleDetectLocation()}
      onRefresh={weather.refreshWeather}
      onToggleTempUnit={weather.toggleTempUnit}
      onToggleWindUnit={weather.toggleWindUnit}
    >
      {content}
    </AppShell>
  );

  return (
    <Routes>
      <Route
        path="/splash"
        element={
          <SplashScreen3D
            statusText={weather.splashStatusText}
            onEnter={() => navigate('/', { replace: true })}
          />
        }
      />

      <Route
        path="/"
        element={withShell(
          <>
            <AdvisoryBanner
              advisory={weather.advisory}
              dismissed={weather.advisoryDismissed}
              onDismiss={weather.dismissAdvisory}
            />
            <HeroCard3D
              current={weather.bundle.current}
              today={weather.today}
              now={weather.now}
              timezone={weather.bundle.location.timezone}
              tempUnit={weather.tempUnit}
              windUnit={weather.windUnit}
            />
            <WorldClock3D
              now={weather.now}
              activeCity={weather.activeCity}
              cities={weather.savedCities}
              onSelectCity={weather.handleSelectCity}
            />
            <HourlyForecast
              hourly={weather.bundle.hourly}
              tempUnit={weather.tempUnit}
              windUnit={weather.windUnit}
            />
            <DailyForecast
              daily={weather.bundle.daily}
              tempUnit={weather.tempUnit}
              windUnit={weather.windUnit}
            />
            <MetricsGrid3D
              current={weather.bundle.current}
              today={weather.today}
              airQuality={weather.bundle.airQuality}
              tempUnit={weather.tempUnit}
              windUnit={weather.windUnit}
            />
          </>,
        )}
      />

      <Route
        path="/forecast"
        element={withShell(
          <>
            <HourlyForecast
              hourly={weather.bundle.hourly}
              tempUnit={weather.tempUnit}
              windUnit={weather.windUnit}
            />
            <DailyForecast
              daily={weather.bundle.daily}
              tempUnit={weather.tempUnit}
              windUnit={weather.windUnit}
            />
          </>,
        )}
      />

      <Route
        path="/clock"
        element={withShell(
          <WorldClock3D
            now={weather.now}
            activeCity={weather.activeCity}
            cities={weather.savedCities}
            onSelectCity={weather.handleSelectCity}
          />,
        )}
      />

      <Route
        path="/telemetry"
        element={withShell(
          <MetricsGrid3D
            current={weather.bundle.current}
            today={weather.today}
            airQuality={weather.bundle.airQuality}
            tempUnit={weather.tempUnit}
            windUnit={weather.windUnit}
          />,
        )}
      />

      <Route
        path="/locations"
        element={
          <view className={`WeatherRoot Theme--${weather.theme}`}>
            <view className="AtmosphereGlow AtmosphereGlow--top" />
            <view className="AtmosphereGlow AtmosphereGlow--bottom" />
            <CitySearchModal
              visible={true}
              activeCity={weather.activeCity}
              savedCities={weather.savedCities}
              locating={weather.locating}
              onSelectCity={weather.handleSelectCity}
              onToggleSaveCity={weather.handleToggleSaveCity}
              onDetectLocation={() => void weather.handleDetectLocation()}
              onClose={() => navigate('/')}
            />
          </view>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
