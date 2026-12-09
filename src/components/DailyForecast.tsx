import { useState } from '@lynx-js/react';

import type {
  DailyForecastItem,
  TempUnit,
  WindUnit,
} from '../types/weather.js';
import {
  formatClockTime,
  formatTemp,
  formatWind,
  getWeatherMeta,
} from '../utils/weatherCodes.js';

interface DailyForecastProps {
  daily: DailyForecastItem[];
  tempUnit: TempUnit;
  windUnit: WindUnit;
}

export function DailyForecast({
  daily,
  tempUnit,
  windUnit,
}: DailyForecastProps) {
  const [expandedDate, setExpandedDate] = useState<string | null>(
    daily[0]?.date ?? null,
  );

  const weekMin = Math.min(...daily.map((d) => d.tempMin), 0);
  const weekMax = Math.max(...daily.map((d) => d.tempMax), 30);
  const span = Math.max(1, weekMax - weekMin);

  const toggleDay = (date: string) => {
    setExpandedDate((prev) => (prev === date ? null : date));
  };

  return (
    <view className="Section3D">
      <view className="Section3D-header">
        <text className="Section3D-title">7-DAY OUTLOOK</text>
        <text className="Section3D-subtitle">Tap a day for details</text>
      </view>

      <view className="DailyList">
        {daily.map((day) => {
          const meta = getWeatherMeta(day.weatherCode);
          const leftPct = Math.max(
            0,
            Math.min(85, ((day.tempMin - weekMin) / span) * 100),
          );
          const widthPct = Math.max(
            12,
            Math.min(100 - leftPct, ((day.tempMax - day.tempMin) / span) * 100),
          );
          const isExpanded = expandedDate === day.date;

          return (
            <view
              key={day.date}
              className={`DailyCard3D ${isExpanded ? 'DailyCard3D--open' : ''}`}
              bindtap={() => toggleDay(day.date)}
            >
              <view className="DailyCard3D-row">
                <view className="DailyCard3D-dayCol">
                  <text className="DailyCard3D-day">
                    {`${day.dayName} ${isExpanded ? '▴' : '▾'}`}
                  </text>
                  <text className="DailyCard3D-cond">{meta.shortLabel}</text>
                </view>

                <view className="DailyCard3D-iconCol">
                  <text className="DailyCard3D-glyph">{meta.glyph}</text>
                  {day.precipitationProbabilityMax > 10 && (
                    <text className="DailyCard3D-precip">
                      {Math.round(day.precipitationProbabilityMax)}%
                    </text>
                  )}
                </view>

                <view className="DailyCard3D-rangeCol">
                  <text className="DailyCard3D-min">
                    {formatTemp(day.tempMin, tempUnit)}
                  </text>
                  <view className="DailyCard3D-track">
                    <view
                      className="DailyCard3D-fill"
                      style={{
                        marginLeft: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                    />
                  </view>
                  <text className="DailyCard3D-max">
                    {formatTemp(day.tempMax, tempUnit)}
                  </text>
                </view>
              </view>

              {isExpanded && (
                <view className="DailyCard3D-details">
                  <view className="DailyCard3D-detailItem">
                    <text className="DailyCard3D-detailLabel">Sunrise</text>
                    <text className="DailyCard3D-detailValue">
                      {formatClockTime(day.sunrise)}
                    </text>
                  </view>
                  <view className="DailyCard3D-detailItem">
                    <text className="DailyCard3D-detailLabel">Sunset</text>
                    <text className="DailyCard3D-detailValue">
                      {formatClockTime(day.sunset)}
                    </text>
                  </view>
                  <view className="DailyCard3D-detailItem">
                    <text className="DailyCard3D-detailLabel">UV / Rain</text>
                    <text className="DailyCard3D-detailValue">
                      {`UV ${Math.round(day.uvIndexMax)} • ${day.precipitationSum.toFixed(1)}mm`}
                    </text>
                  </view>
                  <view className="DailyCard3D-detailItem">
                    <text className="DailyCard3D-detailLabel">Max Wind</text>
                    <text className="DailyCard3D-detailValue">
                      {formatWind(day.windSpeedMax, windUnit)}
                    </text>
                  </view>
                </view>
              )}
            </view>
          );
        })}
      </view>
    </view>
  );
}
