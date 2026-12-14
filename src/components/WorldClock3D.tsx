import { useState } from '@lynx-js/react';

import { useLiveClock } from '../hooks/useLiveClock.js';
import type { CityLocation } from '../types/weather.js';
import {
  formatZonedDate,
  formatZonedTime,
  isZonedDaytime,
} from '../utils/weatherCodes.js';

interface WorldClock3DProps {
  now?: Date;
  activeCity: CityLocation;
  cities: CityLocation[];
  use24Hour?: boolean;
  onToggle24Hour?: () => void;
  onSelectCity: (city: CityLocation) => void;
}

export function WorldClock3D({
  now,
  activeCity,
  cities,
  use24Hour: controlledUse24Hour,
  onToggle24Hour,
  onSelectCity,
}: WorldClock3DProps) {
  const [localUse24Hour, setLocalUse24Hour] = useState(false);
  const use24Hour = controlledUse24Hour ?? localUse24Hour;
  const handleToggle24Hour =
    onToggle24Hour ?? (() => setLocalUse24Hour((prev) => !prev));
  const liveNow = useLiveClock(now);

  const uniqueCities = cities.some((c) => c.id === activeCity.id)
    ? cities
    : [activeCity, ...cities];

  return (
    <view className="Section3D">
      <view className="Section3D-header">
        <view>
          <text className="Section3D-title">WORLD CLOCK</text>
          <text className="Section3D-subtitle">
            Live time • Tap city to switch
          </text>
        </view>

        <view
          className="UnitBtn3D"
          bindtap={handleToggle24Hour}
        >
          <text className="UnitBtn3D-text">{use24Hour ? '24H' : '12H'}</text>
        </view>
      </view>

      <scroll-view
        className="WorldClockScroll"
        scroll-orientation="horizontal"
        scroll-bar-enable={false}
      >
        <view className="WorldClockTrack">
          {uniqueCities.map((city) => {
            const isActive = city.id === activeCity.id;
            const isDay = isZonedDaytime(liveNow, city.timezone);
            const timeStr = formatZonedTime(liveNow, city.timezone, use24Hour);
            const dateStr = formatZonedDate(liveNow, city.timezone);

            return (
              <view
                key={`wc-${city.id}`}
                className={`WorldClockCard3D ${
                  isActive ? 'WorldClockCard3D--active' : ''
                }`}
                bindtap={() => onSelectCity(city)}
              >
                <view className="WorldClockCard3D-top">
                  <text className="WorldClockCard3D-city">{city.name}</text>
                  <text className="WorldClockCard3D-phase">
                    {isDay ? '☀️' : '🌙'}
                  </text>
                </view>

                <text className="WorldClockCard3D-time">{timeStr}</text>
                <text className="WorldClockCard3D-date">{dateStr}</text>
                <text className="WorldClockCard3D-tz">
                  {city.timezone ?? city.country}
                </text>
              </view>
            );
          })}
        </view>
      </scroll-view>
    </view>
  );
}
