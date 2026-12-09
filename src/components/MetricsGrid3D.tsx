import { useState } from '@lynx-js/react';

import type {
  AirQualityData,
  CurrentWeather,
  DailyForecastItem,
  TempUnit,
  WindUnit,
} from '../types/weather.js';
import {
  computeDewPoint,
  formatClockTime,
  formatTemp,
  formatWind,
  getAqiInfo,
  getCompassDirection,
  getUvInfo,
} from '../utils/weatherCodes.js';

interface MetricsGrid3DProps {
  current: CurrentWeather;
  today?: DailyForecastItem;
  airQuality: AirQualityData;
  tempUnit: TempUnit;
  windUnit: WindUnit;
}

type MetricKey = 'aqi' | 'uv' | 'wind' | 'humidity' | 'pressure' | 'solar';

export function MetricsGrid3D({
  current,
  today,
  airQuality,
  tempUnit,
  windUnit,
}: MetricsGrid3DProps) {
  const [activeMetric, setActiveMetric] = useState<MetricKey | null>(null);

  const aqiInfo = getAqiInfo(airQuality.usAqi);
  const uvInfo = getUvInfo(current.uvIndex);
  const dewPointC = computeDewPoint(current.temperature, current.humidity);
  const visibilityKm = (current.visibilityMeters / 1000).toFixed(1);

  const toggleMetric = (key: MetricKey) => {
    setActiveMetric((prev) => (prev === key ? null : key));
  };

  const humidityComfort =
    current.humidity < 30
      ? 'Dry air — stay hydrated.'
      : current.humidity <= 65
        ? 'Comfortable humidity range.'
        : 'Humid — feels warmer than actual temp.';

  const pressureTrend =
    current.pressureMsl >= 1020
      ? 'High pressure — calm, settled conditions.'
      : current.pressureMsl <= 1005
        ? 'Low pressure — unsettled weather possible.'
        : 'Normal sea-level atmospheric pressure.';

  return (
    <view className="Section3D">
      <view className="Section3D-header">
        <text className="Section3D-title">ATMOSPHERIC TELEMETRY</text>
        <text className="Section3D-subtitle">Tap any card for insights</text>
      </view>

      {/* Full-width Air Quality 3D Card */}
      <view
        className={`MetricCard3D MetricCard3D--wide ${
          activeMetric === 'aqi' ? 'MetricCard3D--active' : ''
        }`}
        bindtap={() => toggleMetric('aqi')}
      >
        <view className="MetricCard3D-head">
          <text className="MetricCard3D-label">AIR QUALITY (US AQI)</text>
          <view
            className="MetricCard3D-chip"
            style={{ borderColor: aqiInfo.color }}
          >
            <text
              className="MetricCard3D-chipText"
              style={{ color: aqiInfo.color }}
            >
              {aqiInfo.label}
            </text>
          </view>
        </view>

        <view className="MetricCard3D-aqiRow">
          <text className="MetricCard3D-bigValue">{airQuality.usAqi}</text>
          <text className="MetricCard3D-advice">{aqiInfo.advice}</text>
        </view>

        <view className="Gauge3D-track">
          <view
            className="Gauge3D-fill"
            style={{
              width: `${aqiInfo.percent}%`,
              backgroundColor: aqiInfo.color,
            }}
          />
        </view>

        <view className="AqiSubgrid">
          <view className="AqiSubgrid-item">
            <text className="AqiSubgrid-k">PM2.5</text>
            <text className="AqiSubgrid-v">{airQuality.pm25}</text>
          </view>
          <view className="AqiSubgrid-item">
            <text className="AqiSubgrid-k">PM10</text>
            <text className="AqiSubgrid-v">{airQuality.pm10}</text>
          </view>
          <view className="AqiSubgrid-item">
            <text className="AqiSubgrid-k">O₃</text>
            <text className="AqiSubgrid-v">{airQuality.ozone}</text>
          </view>
          <view className="AqiSubgrid-item">
            <text className="AqiSubgrid-k">NO₂</text>
            <text className="AqiSubgrid-v">{airQuality.no2}</text>
          </view>
        </view>

        {activeMetric === 'aqi' && (
          <view className="MetricCard3D-drawer">
            <text className="MetricCard3D-drawerText">
              Fine particulates (PM2.5) at {airQuality.pm25} µg/m³. Tap again to
              collapse.
            </text>
          </view>
        )}
      </view>

      {/* 2-Column 3D Bento Grid */}
      <view className="BentoRow">
        {/* UV Index */}
        <view
          className={`MetricCard3D BentoCard ${
            activeMetric === 'uv' ? 'MetricCard3D--active' : ''
          }`}
          bindtap={() => toggleMetric('uv')}
        >
          <text className="MetricCard3D-label">UV INDEX</text>
          <text className="MetricCard3D-value">
            {Math.round(current.uvIndex)}
          </text>
          <text className="MetricCard3D-sub" style={{ color: uvInfo.color }}>
            {uvInfo.label}
          </text>
          <view className="Gauge3D-track">
            <view
              className="Gauge3D-fill"
              style={{
                width: `${uvInfo.percent}%`,
                backgroundColor: uvInfo.color,
              }}
            />
          </view>
          <text className="MetricCard3D-note">{uvInfo.advice}</text>
          {activeMetric === 'uv' && (
            <view className="MetricCard3D-drawer">
              <text className="MetricCard3D-drawerText">
                Peak UV today: {today ? Math.round(today.uvIndexMax) : '--'}
              </text>
            </view>
          )}
        </view>

        {/* Wind Compass */}
        <view
          className={`MetricCard3D BentoCard ${
            activeMetric === 'wind' ? 'MetricCard3D--active' : ''
          }`}
          bindtap={() => toggleMetric('wind')}
        >
          <text className="MetricCard3D-label">WIND & GUSTS</text>
          <view className="Compass3D">
            <view className="Compass3D-ring">
              <text className="Compass3D-n">N</text>
              <view
                className="Compass3D-needle"
                style={{
                  transform: `rotate(${current.windDirection}deg)`,
                }}
              />
              <view className="Compass3D-center" />
            </view>
          </view>
          <text className="MetricCard3D-sub">
            {formatWind(current.windSpeed, windUnit)} •{' '}
            {getCompassDirection(current.windDirection)}
          </text>
          <text className="MetricCard3D-note">
            Gusts up to {formatWind(current.windGusts, windUnit)}
          </text>
          {activeMetric === 'wind' && (
            <view className="MetricCard3D-drawer">
              <text className="MetricCard3D-drawerText">
                Bearing: {Math.round(current.windDirection)}°
              </text>
            </view>
          )}
        </view>
      </view>

      <view className="BentoRow">
        {/* Humidity & Dew Point */}
        <view
          className={`MetricCard3D BentoCard ${
            activeMetric === 'humidity' ? 'MetricCard3D--active' : ''
          }`}
          bindtap={() => toggleMetric('humidity')}
        >
          <text className="MetricCard3D-label">HUMIDITY</text>
          <text className="MetricCard3D-value">
            {Math.round(current.humidity)}%
          </text>
          <text className="MetricCard3D-sub">
            Dew point {formatTemp(dewPointC, tempUnit)}
          </text>
          <text className="MetricCard3D-note">
            Cloud cover {Math.round(current.cloudCover)}%
          </text>
          {activeMetric === 'humidity' && (
            <view className="MetricCard3D-drawer">
              <text className="MetricCard3D-drawerText">{humidityComfort}</text>
            </view>
          )}
        </view>

        {/* Pressure & Visibility */}
        <view
          className={`MetricCard3D BentoCard ${
            activeMetric === 'pressure' ? 'MetricCard3D--active' : ''
          }`}
          bindtap={() => toggleMetric('pressure')}
        >
          <text className="MetricCard3D-label">PRESSURE</text>
          <text className="MetricCard3D-value">
            {Math.round(current.pressureMsl)}
          </text>
          <text className="MetricCard3D-sub">hPa (Sea Level)</text>
          <text className="MetricCard3D-note">Visibility {visibilityKm} km</text>
          {activeMetric === 'pressure' && (
            <view className="MetricCard3D-drawer">
              <text className="MetricCard3D-drawerText">{pressureTrend}</text>
            </view>
          )}
        </view>
      </view>

      {/* Sunrise & Sunset Solar Arc Card */}
      <view
        className={`MetricCard3D MetricCard3D--wide ${
          activeMetric === 'solar' ? 'MetricCard3D--active' : ''
        }`}
        bindtap={() => toggleMetric('solar')}
      >
        <view className="MetricCard3D-head">
          <text className="MetricCard3D-label">SOLAR CYCLE</text>
          <text className="MetricCard3D-sub">
            {current.isDay ? 'Sun Above Horizon' : 'Night Phase'}
          </text>
        </view>

        <view className="SolarArc3D">
          <view className="SolarArc3D-curve" />
          <view
            className={`SolarArc3D-orb ${
              current.isDay ? 'SolarArc3D-orb--day' : 'SolarArc3D-orb--night'
            }`}
          />
        </view>

        <view className="SolarTimesRow">
          <view>
            <text className="SolarTimes-label">SUNRISE</text>
            <text className="SolarTimes-val">
              {today ? formatClockTime(today.sunrise) : '--:--'}
            </text>
          </view>
          <view className="SolarTimes-right">
            <text className="SolarTimes-label">SUNSET</text>
            <text className="SolarTimes-val">
              {today ? formatClockTime(today.sunset) : '--:--'}
            </text>
          </view>
        </view>

        {activeMetric === 'solar' && (
          <view className="MetricCard3D-drawer">
            <text className="MetricCard3D-drawerText">
              Coordinates: {current.isDay ? 'Daylight window active' : 'Astronomical night'} • Local time {formatClockTime(current.time)}
            </text>
          </view>
        )}
      </view>
    </view>
  );
}
