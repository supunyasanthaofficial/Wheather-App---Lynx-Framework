import { useState } from '@lynx-js/react';

import { useLiveClock } from '../hooks/useLiveClock.js';
import type {
  CurrentWeather,
  DailyForecastItem,
  TempUnit,
  WindUnit,
} from '../types/weather.js';
import {
  computeDewPoint,
  formatTemp,
  formatWind,
  formatZonedTime,
  getCompassDirection,
  getWeatherMeta,
  getWeatherVisual,
} from '../utils/weatherCodes.js';
import { WeatherScene3D } from './WeatherScene3D.js';

interface HeroCard3DProps {
  current: CurrentWeather;
  today?: DailyForecastItem;
  now?: Date;
  timezone?: string;
  tempUnit: TempUnit;
  windUnit: WindUnit;
}

const TILT_MODES = [
  { label: '3D Center', transform: 'perspective(900px) rotateX(4deg) rotateY(0deg)' },
  { label: '3D Left', transform: 'perspective(900px) rotateX(6deg) rotateY(-9deg) scale(1.01)' },
  { label: '3D Right', transform: 'perspective(900px) rotateX(6deg) rotateY(9deg) scale(1.01)' },
];

function HeroClockBadge({
  isDay,
  now,
  timezone,
}: {
  isDay: boolean;
  now?: Date;
  timezone?: string;
}) {
  const liveNow = useLiveClock(now);
  return (
    <view className="HeroCard3D-badge">
      <text className="HeroCard3D-badgeText">
        {`${isDay ? 'DAYLIGHT' : 'NIGHT'} • ${formatZonedTime(liveNow, timezone)}`}
      </text>
    </view>
  );
}

export function HeroCard3D({
  current,
  today,
  now,
  timezone,
  tempUnit,
  windUnit,
}: HeroCard3DProps) {
  const [tiltIndex, setTiltIndex] = useState(0);
  const [showDetails, setShowDetails] = useState(false);

  const meta = getWeatherMeta(current.weatherCode);
  const visual = getWeatherVisual(current.weatherCode, current.isDay);
  const currentTilt = TILT_MODES[tiltIndex];
  const dewPointC = computeDewPoint(current.temperature, current.humidity);

  const handleCycleTilt = (ev?: { stopPropagation?: () => void }) => {
    ev?.stopPropagation?.();
    setTiltIndex((prev) => (prev + 1) % TILT_MODES.length);
  };

  const handleToggleView = () => {
    setShowDetails((prev) => !prev);
  };

  return (
    <view className="HeroStage">
      <view
        className="HeroCard3D"
        style={{ transform: currentTilt.transform }}
        bindtap={handleToggleView}
      >
        <view className="HeroCard3D-gloss" />
        <view className="HeroCard3D-topRow">
          <HeroClockBadge
            isDay={current.isDay}
            now={now}
            timezone={timezone}
          />

          <view className="HeroCard3D-chipGroup">
            <view className="HeroCard3D-tiltChip">
              <text className="HeroCard3D-tiltText">
                {showDetails ? '3D Scene ⇄' : 'Live Details ⇄'}
              </text>
            </view>
            <view className="HeroCard3D-tiltChip" bindtap={handleCycleTilt}>
              <text className="HeroCard3D-tiltText">{`${currentTilt.label} ↻`}</text>
            </view>
          </view>
        </view>

        {!showDetails ? (
          <view className="HeroCard3D-main">
            <WeatherScene3D visual={visual} />

            <view className="HeroCard3D-tempBlock">
              <text className="HeroCard3D-temp">
                {formatTemp(current.temperature, tempUnit)}
              </text>
              <text className="HeroCard3D-condition">{meta.label}</text>
              <text className="HeroCard3D-feels">
                Feels like {formatTemp(current.apparentTemperature, tempUnit)}
              </text>
            </view>
          </view>
        ) : (
          <view className="HeroDetailsGrid">
            <view className="HeroDetailTile">
              <text className="HeroDetailTile-k">PRECIPITATION</text>
              <text className="HeroDetailTile-v">
                {current.precipitation.toFixed(1)} mm
              </text>
            </view>
            <view className="HeroDetailTile">
              <text className="HeroDetailTile-k">CLOUD COVER</text>
              <text className="HeroDetailTile-v">
                {Math.round(current.cloudCover)}%
              </text>
            </view>
            <view className="HeroDetailTile">
              <text className="HeroDetailTile-k">DEW POINT</text>
              <text className="HeroDetailTile-v">
                {formatTemp(dewPointC, tempUnit)}
              </text>
            </view>
            <view className="HeroDetailTile">
              <text className="HeroDetailTile-k">VISIBILITY</text>
              <text className="HeroDetailTile-v">
                {(current.visibilityMeters / 1000).toFixed(1)} km
              </text>
            </view>
          </view>
        )}

        <view className="HeroCard3D-footer">
          <view className="HeroCard3D-statPill">
            <text className="HeroCard3D-statLabel">HIGH / LOW</text>
            <text className="HeroCard3D-statValue">
              {today
                ? `${formatTemp(today.tempMax, tempUnit)} / ${formatTemp(today.tempMin, tempUnit)}`
                : '-- / --'}
            </text>
          </view>

          <view className="HeroCard3D-statPill">
            <text className="HeroCard3D-statLabel">PRECIP</text>
            <text className="HeroCard3D-statValue">
              {today ? `${Math.round(today.precipitationProbabilityMax)}%` : '0%'}
            </text>
          </view>

          <view className="HeroCard3D-statPill">
            <text className="HeroCard3D-statLabel">WIND</text>
            <text className="HeroCard3D-statValue">
              {formatWind(current.windSpeed, windUnit)}{' '}
              {getCompassDirection(current.windDirection)}
            </text>
          </view>
        </view>
      </view>
    </view>
  );
}
