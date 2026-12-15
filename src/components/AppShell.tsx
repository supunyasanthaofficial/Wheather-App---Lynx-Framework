import type { ReactNode } from '@lynx-js/react';
import { useLocation, useNavigate } from '../router/LynxRouter.js';

import type {
  CityLocation,
  TempUnit,
  WeatherBundle,
  WeatherTheme,
  WindUnit,
} from '../types/weather.js';

export type AppRoutePath =
  | '/splash'
  | '/'
  | '/forecast'
  | '/clock'
  | '/telemetry'
  | '/locations';

interface NavTabItem {
  path: Exclude<AppRoutePath, '/splash'>;
  label: string;
  icon: string;
}

const NAV_TABS: NavTabItem[] = [
  { path: '/', label: 'Home', icon: '⛅' },
  { path: '/forecast', label: 'Forecast', icon: '📅' },
  { path: '/clock', label: 'Clock', icon: '🕒' },
  { path: '/telemetry', label: 'Metrics', icon: '📡' },
  { path: '/locations', label: 'Cities', icon: '⌖' },
];

interface AppShellProps {
  theme: WeatherTheme;
  bundle: WeatherBundle | null;
  error: string | null;
  lastUpdatedText: string | null;
  activeCity: CityLocation;
  savedCities: CityLocation[];
  loading: boolean;
  locating: boolean;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  onSelectCity: (city: CityLocation) => void;
  onDetectLocation: () => void;
  onRefresh: () => void;
  onToggleTempUnit: () => void;
  onToggleWindUnit: () => void;
  children: ReactNode;
}

export function AppShell({
  theme,
  bundle,
  error,
  lastUpdatedText,
  activeCity,
  savedCities,
  loading,
  locating,
  tempUnit,
  windUnit,
  onSelectCity,
  onDetectLocation,
  onRefresh,
  onToggleTempUnit,
  onToggleWindUnit,
  children,
}: AppShellProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const headerCity = bundle?.location.name ?? activeCity.name;
  const headerCountry = bundle?.location.country ?? activeCity.country;
  const isLive = bundle?.source === 'live';
  const badgeText = loading
    ? 'SYNCING'
    : !bundle
      ? 'OFFLINE'
      : bundle.source === 'live'
        ? 'LIVE'
        : bundle.source === 'cached'
          ? 'CACHED'
          : 'DEMO';

  return (
    <view className={`WeatherRoot Theme--${theme}`}>
      <view className="AtmosphereGlow AtmosphereGlow--top" />
      <view className="AtmosphereGlow AtmosphereGlow--bottom" />

      <scroll-view className="MainScroll" scroll-orientation="vertical">
        <view className="Container Container--withNav">
          {/* Header Bar */}
          <view className="HeaderBar">
            <view
              className="LocationPill3D"
              bindtap={() => navigate('/locations')}
            >
              <text className="LocationPill3D-pin">⌖</text>
              <view className="LocationPill3D-textWrap">
                <text className="LocationPill3D-city">{headerCity}</text>
                <text className="LocationPill3D-country">{headerCountry}</text>
              </view>
              <text className="LocationPill3D-chevron">▾</text>
            </view>

            <view className="HeaderControls">
              <view className="UnitBtn3D" bindtap={onToggleTempUnit}>
                <text className="UnitBtn3D-text">{`°${tempUnit}`}</text>
              </view>

              <view className="UnitBtn3D" bindtap={onToggleWindUnit}>
                <text className="UnitBtn3D-text">
                  {windUnit === 'kmh' ? 'km/h' : 'mph'}
                </text>
              </view>

              <view className="UnitBtn3D" bindtap={onRefresh}>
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
                  bindtap={onDetectLocation}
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
                      bindtap={() => onSelectCity(city)}
                    >
                      <text className="CityChip3D-text">{city.name}</text>
                    </view>
                  );
                })}
                <view
                  className="CityChip3D CityChip3D--add"
                  bindtap={() => navigate('/locations')}
                >
                  <text className="CityChip3D-text">+ Search</text>
                </view>
              </view>
            </scroll-view>

            <view
              className={`SourceBadge ${
                isLive ? 'SourceBadge--live' : 'SourceBadge--demo'
              }`}
            >
              <text className="SourceBadge-text">{badgeText}</text>
            </view>
          </view>

          {error && bundle && (
            <view className="LiveErrorBar" bindtap={onRefresh}>
              <text className="LiveErrorBar-text">
                {`Live sync failed (${error}) • Tap to retry`}
              </text>
            </view>
          )}

          {children}

          <view className="FooterSpace">
            <text className="FooterNote">
              {lastUpdatedText
                ? `Lynx 3D Weather • ${lastUpdatedText} • Open-Meteo`
                : 'Lynx 3D Weather • Real-Time Open-Meteo Telemetry'}
            </text>
          </view>
        </view>
      </scroll-view>

      <view className="BottomNav3D">
        {NAV_TABS.map((tab) => {
          const isActive = location.pathname === tab.path;
          return (
            <view
              key={tab.path}
              className={`BottomNav3D-item ${
                isActive ? 'BottomNav3D-item--active' : ''
              }`}
              bindtap={() => navigate(tab.path)}
            >
              <text className="BottomNav3D-icon">{tab.icon}</text>
              <text className="BottomNav3D-label">{tab.label}</text>
            </view>
          );
        })}
      </view>
    </view>
  );
}
