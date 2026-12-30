import type {
  DailyForecastItem,
  HistoricalDayComparison,
  TempUnit,
} from '../types/weather.js';
import { formatTemp, getWeatherMeta } from '../utils/weatherCodes.js';

interface HistoricalComparison3DProps {
  historical?: HistoricalDayComparison;
  today?: DailyForecastItem;
  tempUnit: TempUnit;
}

export function HistoricalComparison3D({
  historical,
  today,
  tempUnit,
}: HistoricalComparison3DProps) {
  if (!historical || !today) {
    return null;
  }

  const meta = getWeatherMeta(historical.weatherCode);
  const deltaMax = Math.round(today.tempMax - historical.tempMax);
  const deltaLabel =
    deltaMax === 0
      ? 'Same high as last year'
      : deltaMax > 0
        ? `${deltaMax}° warmer than last year`
        : `${Math.abs(deltaMax)}° cooler than last year`;

  return (
    <view className="SectionBlock">
      <view className="SectionHeader">
        <text className="SectionHeader__title">ON THIS DAY (1 YEAR AGO)</text>
        <text className="SectionHeader__meta">{historical.date}</text>
      </view>
      <view className="MetricCard3D">
        <view className="MetricCard3D__header">
          <text className="MetricCard3D__label">
            {meta.label}
          </text>
          <text className="MetricCard3D__badge">{deltaLabel}</text>
        </view>
        <text className="MetricCard3D__value">
          {formatTemp(historical.tempMax, tempUnit)} /{' '}
          {formatTemp(historical.tempMin, tempUnit)}
        </text>
        <text className="MetricCard3D__sub">
          Today: {formatTemp(today.tempMax, tempUnit)} /{' '}
          {formatTemp(today.tempMin, tempUnit)} • Last year rain:{' '}
          {historical.precipitationSum.toFixed(1)} mm
        </text>
      </view>
    </view>
  );
}
