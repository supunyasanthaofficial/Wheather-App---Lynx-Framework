import { useState } from '@lynx-js/react';

import type { HourlyForecastItem, TempUnit } from '../types/weather.js';
import {
  convertTempNumber,
  formatTemp,
  getWeatherMeta,
} from '../utils/weatherCodes.js';

interface HourlyCharts3DProps {
  hourly: HourlyForecastItem[];
  tempUnit: TempUnit;
}

type ChartMode = 'temp' | 'rain' | 'both';

export function HourlyCharts3D({ hourly, tempUnit }: HourlyCharts3DProps) {
  const [mode, setMode] = useState<ChartMode>('both');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  if (hourly.length === 0) return null;

  const items = hourly.slice(0, 24);
  const temps = items.map((h) => h.temperature);
  const minTempC = Math.min(...temps);
  const maxTempC = Math.max(...temps);
  const tempSpan = Math.max(1, maxTempC - minTempC);

  const peakRainItem = items.reduce(
    (best, cur) =>
      cur.precipitationProbability > best.precipitationProbability ? cur : best,
    items[0],
  );

  const safeIndex = Math.min(selectedIndex, items.length - 1);
  const selected = items[safeIndex];
  const selectedMeta = getWeatherMeta(selected.weatherCode);

  const showTemp = mode === 'temp' || mode === 'both';
  const showRain = mode === 'rain' || mode === 'both';

  return (
    <view className="Section3D">
      <view className="Section3D-header">
        <view>
          <text className="Section3D-title">24-HOUR TRENDS</text>
          <text className="Section3D-subtitle">
            Temperature & rain probability
          </text>
        </view>

        <view className="ChartModeGroup3D">
          {(
            [
              { id: 'both', label: 'Both' },
              { id: 'temp', label: 'Temp' },
              { id: 'rain', label: 'Rain' },
            ] as const
          ).map((tab) => (
            <view
              key={tab.id}
              className={`ChartModeBtn3D ${
                mode === tab.id ? 'ChartModeBtn3D--active' : ''
              }`}
              bindtap={() => setMode(tab.id)}
            >
              <text className="ChartModeBtn3D-text">{tab.label}</text>
            </view>
          ))}
        </view>
      </view>

      <view className="MetricCard3D ChartCard3D">
        {/* Summary Badges */}
        <view className="ChartSummaryRow">
          <view className="ChartSummaryPill">
            <text className="ChartSummaryPill-k">24H RANGE</text>
            <text className="ChartSummaryPill-v">
              {`${formatTemp(minTempC, tempUnit)} – ${formatTemp(maxTempC, tempUnit)}`}
            </text>
          </view>
          <view className="ChartSummaryPill">
            <text className="ChartSummaryPill-k">PEAK RAIN</text>
            <text className="ChartSummaryPill-v ChartSummaryPill-v--rain">
              {`${Math.round(peakRainItem.precipitationProbability)}% (${peakRainItem.label})`}
            </text>
          </view>
        </view>

        {/* Scrollable 24-Hour Bar Plot */}
        <scroll-view
          className="ChartScroll3D"
          scroll-orientation="horizontal"
          scroll-bar-enable={false}
        >
          <view className="ChartTrack3D">
            {items.map((item, idx) => {
              const isSelected = idx === safeIndex;
              const tempRatio = (item.temperature - minTempC) / tempSpan;
              const tempHeightPx = Math.round(16 + tempRatio * 56);
              const rainPct = Math.max(
                0,
                Math.min(100, Math.round(item.precipitationProbability)),
              );
              const rainHeightPx = Math.max(4, Math.round((rainPct / 100) * 56));
              const displayTemp = convertTempNumber(item.temperature, tempUnit);

              return (
                <view
                  key={`chart-${item.time}`}
                  className={`ChartCol3D ${
                    isSelected ? 'ChartCol3D--active' : ''
                  }`}
                  bindtap={() => setSelectedIndex(idx)}
                >
                  <text className="ChartCol3D-val">
                    {showTemp ? `${displayTemp}°` : `${rainPct}%`}
                  </text>

                  <view className="ChartCol3D-bars">
                    {showTemp && (
                      <view className="ChartBarSlot">
                        <view
                          className="ChartBar3D ChartBar3D--temp"
                          style={{ height: `${tempHeightPx}px` }}
                        />
                      </view>
                    )}
                    {showRain && (
                      <view className="ChartBarSlot">
                        <view
                          className="ChartBar3D ChartBar3D--rain"
                          style={{ height: `${rainHeightPx}px` }}
                        />
                      </view>
                    )}
                  </view>

                  {showRain && showTemp && (
                    <text className="ChartCol3D-rainVal">
                      {rainPct > 0 ? `${rainPct}%` : '·'}
                    </text>
                  )}

                  <text className="ChartCol3D-label">{item.label}</text>
                </view>
              );
            })}
          </view>
        </scroll-view>

        {/* Selected Hour Inspector */}
        <view className="ChartInspector3D">
          <text className="ChartInspector3D-main">
            {`${selectedMeta.glyph} ${selected.label} • ${formatTemp(selected.temperature, tempUnit)} (${selectedMeta.shortLabel})`}
          </text>
          <text className="ChartInspector3D-rain">
            {`💧 ${Math.round(selected.precipitationProbability)}% rain`}
          </text>
        </view>
      </view>
    </view>
  );
}
