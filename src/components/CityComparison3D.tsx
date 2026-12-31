import { useEffect, useState } from '@lynx-js/react';

import { fetchWeatherBundle } from '../services/weatherApi.js';
import type {
  CityLocation,
  TempUnit,
  WeatherBundle,
  WindUnit,
} from '../types/weather.js';
import {
  formatTemp,
  formatWind,
  getWeatherMeta,
} from '../utils/weatherCodes.js';

interface CityComparison3DProps {
  savedCities: CityLocation[];
  tempUnit: TempUnit;
  windUnit: WindUnit;
  onSelectCity: (city: CityLocation) => void;
}

export function CityComparison3D({
  savedCities,
  tempUnit,
  windUnit,
  onSelectCity,
}: CityComparison3DProps) {
  const [bundles, setBundles] = useState<WeatherBundle[]>([]);
  const [loading, setLoading] = useState(false);

  const compareCities = savedCities.slice(0, 3);
  const cityKey = compareCities.map((c) => c.id).join(',');

  useEffect(() => {
    if (compareCities.length < 2) {
      setBundles([]);
      return;
    }
    let cancelled = false;
    setLoading(true);

    Promise.all(
      compareCities.map((city) =>
        fetchWeatherBundle(city, { strictLive: false }).catch(() => null),
      ),
    ).then((results) => {
      if (!cancelled) {
        setBundles(results.filter((r): r is WeatherBundle => r !== null));
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cityKey]);

  if (compareCities.length < 2) {
    return null;
  }

  return (
    <view className="SectionBlock">
      <view className="SectionHeader">
        <text className="SectionHeader__title">CITY COMPARISON</text>
        <text className="SectionHeader__meta">
          {loading ? 'Syncing...' : `${bundles.length} cities`}
        </text>
      </view>
      <view className="CityStrip">
        {bundles.map((b) => {
          const meta = getWeatherMeta(b.current.weatherCode);
          return (
            <view
              key={b.location.id}
              className="MetricCard3D"
              style={{ flex: 1, minWidth: '105px' }}
              bindtap={() => onSelectCity(b.location)}
            >
              <text className="MetricCard3D__label">{b.location.name}</text>
              <text className="MetricCard3D__value">
                {formatTemp(b.current.temperature, tempUnit)} • {meta.label}
              </text>
              <text className="MetricCard3D__sub">
                AQI {b.airQuality.usAqi} • {formatWind(b.current.windSpeed, windUnit)}
              </text>
            </view>
          );
        })}
      </view>
    </view>
  );
}
