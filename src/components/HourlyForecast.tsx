import { useState } from '@lynx-js/react';

import type {
  HourlyForecastItem,
  TempUnit,
  WindUnit,
} from '../types/weather.js';
import {
  formatTemp,
  formatWind,
  getWeatherMeta,
} from '../utils/weatherCodes.js';

interface HourlyForecastProps {
  hourly: HourlyForecastItem[];
  tempUnit: TempUnit;
  windUnit: WindUnit;
}

export function HourlyForecast({
  hourly,
  tempUnit,
  windUnit,
}: HourlyForecastProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = hourly[selectedIndex] ?? hourly[0];
  const selectedMeta = selected ? getWeatherMeta(selected.weatherCode) : null;

  return (
    <view className="Section3D">
      <view className="Section3D-header">
        <text className="Section3D-title">24-HOUR FORECAST</text>
        <text className="Section3D-subtitle">Tap an hour to inspect</text>
      </view>

      <scroll-view
        className="HourlyScroll"
        scroll-orientation="horizontal"
        scroll-bar-enable={false}
      >
        <view className="HourlyTrack">
          {hourly.map((item, idx) => {
            const meta = getWeatherMeta(item.weatherCode);
            const isSelected = idx === selectedIndex;
            return (
              <view
                key={item.time}
                className={`HourlyCard3D ${isSelected ? 'HourlyCard3D--active' : ''}`}
                bindtap={() => setSelectedIndex(idx)}
              >
                <text className="HourlyCard3D-time">{item.label}</text>
                <text className="HourlyCard3D-glyph">{meta.glyph}</text>
                <text className="HourlyCard3D-temp">
                  {formatTemp(item.temperature, tempUnit)}
                </text>
                <view className="HourlyCard3D-rainRow">
                  <text className="HourlyCard3D-rain">
                    {item.precipitationProbability > 0
                      ? `${Math.round(item.precipitationProbability)}%`
                      : '—'}
                  </text>
                </view>
              </view>
            );
          })}
        </view>
      </scroll-view>

      {selected && selectedMeta && (
        <view className="HourlyDetailBar3D">
          <view className="HourlyDetailBar3D-item">
            <text className="HourlyDetailBar3D-k">{selected.label}</text>
            <text className="HourlyDetailBar3D-v">{selectedMeta.shortLabel}</text>
          </view>
          <view className="HourlyDetailBar3D-item">
            <text className="HourlyDetailBar3D-k">FEELS</text>
            <text className="HourlyDetailBar3D-v">
              {formatTemp(selected.apparentTemperature, tempUnit)}
            </text>
          </view>
          <view className="HourlyDetailBar3D-item">
            <text className="HourlyDetailBar3D-k">WIND</text>
            <text className="HourlyDetailBar3D-v">
              {formatWind(selected.windSpeed, windUnit)}
            </text>
          </view>
          <view className="HourlyDetailBar3D-item">
            <text className="HourlyDetailBar3D-k">UV</text>
            <text className="HourlyDetailBar3D-v">
              {Math.round(selected.uvIndex)}
            </text>
          </view>
        </view>
      )}
    </view>
  );
}
