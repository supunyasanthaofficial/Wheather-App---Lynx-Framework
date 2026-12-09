import { useCallback, useEffect, useState } from '@lynx-js/react';

import './App.css';
import { CitySearchModal } from './components/CitySearchModal.js';
import { DailyForecast } from './components/DailyForecast.js';
import { HeroCard3D } from './components/HeroCard3D.js';
import { HourlyForecast } from './components/HourlyForecast.js';
import { MetricsGrid3D } from './components/MetricsGrid3D.js';
import { SplashScreen3D } from './components/SplashScreen3D.js';
import { WorldClock3D } from './components/WorldClock3D.js';
import {
  PRESET_CITIES,
  buildFallbackBundle,
  detectCurrentLocation,
  fetchWeatherBundle,
} from './services/weatherApi.js';
import type {
  CityLocation,
  TempUnit,
  WeatherBundle,
  WindUnit,
} from './types/weather.js';
import {
  buildWeatherAdvisory,
  getWeatherTheme,
} from './utils/weatherCodes.js';

export interface AppProps {
  splashDurationMs?: number;
}

export function App({ splashDurationMs = 1800 }: AppProps) {
  const [showSplash, setShowSplash] = useState<boolean>(splashDurationMs > 0);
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
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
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
    if (!showSplash) return;
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, splashDurationMs);
    return () => clearTimeout(timer);
  }, [showSplash, splashDurationMs]);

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

  const theme = getWeatherTheme(
    bundle.current.weatherCode,
    bundle.current.isDay,
  );
  const advisory = buildWeatherAdvisory(bundle.current, bundle.airQuality);
  const today = bundle.daily[0];

  if (showSplash) {
    const statusText = locating
      ? 'Detecting your real location...'
      : loading
        ? `Syncing live weather for ${activeCity.name}...`
        : 'Ready';
    return (
      <SplashScreen3D
        statusText={statusText}
        onEnter={() => setShowSplash(false)}
      />
    );
  }

  return (
    <view className={`WeatherRoot Theme--${theme}`}>
      <view className="AtmosphereGlow AtmosphereGlow--top" />
      <view className="AtmosphereGlow AtmosphereGlow--bottom" />

      <scroll-view className="MainScroll" scroll-orientation="vertical">
        <view className="Container">
          {/* Header Bar */}
          <view className="HeaderBar">
            <view
              className="LocationPill3D"
              bindtap={() => setSearchOpen(true)}
            >
              <text className="LocationPill3D-pin">⌖</text>
              <view className="LocationPill3D-textWrap">
                <text className="LocationPill3D-city">
                  {bundle.location.name}
                </text>
                <text className="LocationPill3D-country">
                  {bundle.location.country}
                </text>
              </view>
              <text className="LocationPill3D-chevron">▾</text>
            </view>

            <view className="HeaderControls">
              <view
                className="UnitBtn3D"
                bindtap={() => setTempUnit((u) => (u === 'C' ? 'F' : 'C'))}
              >
                <text className="UnitBtn3D-text">{`°${tempUnit}`}</text>
              </view>

              <view
                className="UnitBtn3D"
                bindtap={() =>
                  setWindUnit((w) => (w === 'kmh' ? 'mph' : 'kmh'))
                }
              >
                <text className="UnitBtn3D-text">
                  {windUnit === 'kmh' ? 'km/h' : 'mph'}
                </text>
              </view>

              <view
                className="UnitBtn3D"
                bindtap={() => void loadCityWeather(activeCity)}
              >
                <text className="UnitBtn3D-text">{loading ? '…' : '↻'}</text>
              </view>
            </view>
          </view>

          {/* Saved Cities Quick Strip + Real Location + Status */}
          <view className="QuickRow">
            <scroll-view
              className="QuickCitiesScroll"
              scroll-orientation="horizontal"
              scroll-bar-enable={false}
            >
              <view className="QuickCitiesTrack">
                <view
                  className="CityChip3D CityChip3D--locate"
                  bindtap={() => void handleDetectLocation()}
                >
                  <text className="CityChip3D-text">
                    {locating ? '📍 Locating...' : '📍 My Location'}
                  </text>
                </view>
                {savedCities.map((city) => {
                  const isActive = city.id === activeCity.id;
                  return (
                    <view
                      key={city.id}
                      className={`CityChip3D ${
                        isActive ? 'CityChip3D--active' : ''
                      }`}
                      bindtap={() => handleSelectCity(city)}
                    >
                      <text className="CityChip3D-text">{city.name}</text>
                    </view>
                  );
                })}
                <view
                  className="CityChip3D CityChip3D--add"
                  bindtap={() => setSearchOpen(true)}
                >
                  <text className="CityChip3D-text">+ Search</text>
                </view>
              </view>
            </scroll-view>

            <view
              className={`SourceBadge ${
                bundle.source === 'live'
                  ? 'SourceBadge--live'
                  : 'SourceBadge--demo'
              }`}
            >
              <text className="SourceBadge-text">
                {loading
                  ? 'SYNCING'
                  : bundle.source === 'live'
                    ? 'LIVE'
                    : 'OFFLINE DEMO'}
              </text>
            </view>
          </view>

          {/* Weather Advisory Banner */}
          {advisory && !advisoryDismissed && (
            <view
              className={`Advisory3D Advisory3D--${advisory.level}`}
              bindtap={() => setAdvisoryDismissed(true)}
            >
              <view className="Advisory3D-head">
                <text className="Advisory3D-title">{advisory.title}</text>
                <text className="Advisory3D-dismiss">Dismiss ✕</text>
              </view>
              <text className="Advisory3D-msg">{advisory.message}</text>
            </view>
          )}

          {/* 3D Interactive Hero Weather Card */}
          <HeroCard3D
            current={bundle.current}
            today={today}
            now={now}
            timezone={bundle.location.timezone}
            tempUnit={tempUnit}
            windUnit={windUnit}
          />

          {/* Real-Time World Clock */}
          <WorldClock3D
            now={now}
            activeCity={activeCity}
            cities={savedCities}
            onSelectCity={handleSelectCity}
          />

          {/* 24-Hour Forecast */}
          <HourlyForecast
            hourly={bundle.hourly}
            tempUnit={tempUnit}
            windUnit={windUnit}
          />

          {/* 7-Day Forecast */}
          <DailyForecast
            daily={bundle.daily}
            tempUnit={tempUnit}
            windUnit={windUnit}
          />

          {/* 3D Atmospheric Telemetry Bento Grid */}
          <MetricsGrid3D
            current={bundle.current}
            today={today}
            airQuality={bundle.airQuality}
            tempUnit={tempUnit}
            windUnit={windUnit}
          />

          <view className="FooterSpace">
            <text className="FooterNote">
              Lynx 3D Weather • Powered by Open-Meteo
            </text>
          </view>
        </view>
      </scroll-view>

      <CitySearchModal
        visible={searchOpen}
        activeCity={activeCity}
        savedCities={savedCities}
        locating={locating}
        onSelectCity={handleSelectCity}
        onToggleSaveCity={handleToggleSaveCity}
        onDetectLocation={() => void handleDetectLocation()}
        onClose={() => setSearchOpen(false)}
      />
    </view>
  );
}
