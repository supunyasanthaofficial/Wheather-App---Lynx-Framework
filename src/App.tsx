import { useEffect } from '@lynx-js/react';

import './App.css';
import type { AppRoutePath } from './components/AppShell.js';
import { SplashScreen3D } from './components/SplashScreen3D.js';
import { WeatherProvider, useWeather } from './context/WeatherContext.js';
import {
  ClockPage,
  ForecastPage,
  HomePage,
  LocationsPage,
  TelemetryPage,
} from './pages/DashboardPages.js';
import {
  MemoryRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from './router/LynxRouter.js';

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
      <WeatherProvider>
        <AppRoutes splashDurationMs={splashDurationMs} />
      </WeatherProvider>
    </MemoryRouter>
  );
}

function AppRoutes({ splashDurationMs }: { splashDurationMs: number }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { splashStatusText } = useWeather();

  useEffect(() => {
    if (location.pathname !== '/splash' || splashDurationMs <= 0) return;
    const timer = setTimeout(() => {
      navigate('/', { replace: true });
    }, splashDurationMs);
    return () => clearTimeout(timer);
  }, [location.pathname, splashDurationMs, navigate]);

  return (
    <Routes>
      <Route
        path="/splash"
        element={
          <SplashScreen3D
            statusText={splashStatusText}
            onEnter={() => navigate('/', { replace: true })}
          />
        }
      />
      <Route path="/" element={<HomePage />} />
      <Route path="/forecast" element={<ForecastPage />} />
      <Route path="/clock" element={<ClockPage />} />
      <Route path="/telemetry" element={<TelemetryPage />} />
      <Route path="/locations" element={<LocationsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
