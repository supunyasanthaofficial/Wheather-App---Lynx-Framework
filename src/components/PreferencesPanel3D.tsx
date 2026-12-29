import type {
  AlertThresholds,
  ThemeMode,
} from '../services/preferencesStorage.js';
import type { WeatherBundle } from '../types/weather.js';

interface PreferencesPanel3DProps {
  themeMode: ThemeMode;
  reducedMotion: boolean;
  alertThresholds: AlertThresholds;
  bundle: WeatherBundle | null;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onToggleReducedMotion: () => void;
  onUpdateThresholds: (next: AlertThresholds) => void;
}

const THEME_MODES: { value: ThemeMode; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'day', label: 'Day' },
  { value: 'night', label: 'Night' },
  { value: 'high-contrast', label: 'Contrast' },
];

export function evaluateThresholdAlerts(
  bundle: WeatherBundle | null,
  thresholds: AlertThresholds,
): string[] {
  if (!bundle) return [];
  const alerts: string[] = [];
  const nextRain = bundle.hourly[0]?.precipitationProbability ?? 0;
  if (nextRain >= thresholds.rainProbability) {
    alerts.push(`Rain probability ${nextRain}% (≥ ${thresholds.rainProbability}%)`);
  }
  if (bundle.current.uvIndex >= thresholds.uvIndex) {
    alerts.push(
      `UV Index ${bundle.current.uvIndex.toFixed(1)} (≥ ${thresholds.uvIndex})`,
    );
  }
  if (bundle.airQuality.usAqi >= thresholds.aqi) {
    alerts.push(`US AQI ${bundle.airQuality.usAqi} (≥ ${thresholds.aqi})`);
  }
  return alerts;
}

export function PreferencesPanel3D({
  themeMode,
  reducedMotion,
  alertThresholds,
  bundle,
  onChangeThemeMode,
  onToggleReducedMotion,
  onUpdateThresholds,
}: PreferencesPanel3DProps) {
  const triggered = evaluateThresholdAlerts(bundle, alertThresholds);

  return (
    <view className="SectionBlock">
      <view className="SectionHeader">
        <text className="SectionHeader__title">PREFERENCES & ALERTS</text>
        <text className="SectionHeader__meta">
          {triggered.length > 0
            ? `${triggered.length} active alert`
            : 'All clear'}
        </text>
      </view>

      {triggered.length > 0 && (
        <view className="MetricCard3D" style={{ marginBottom: '10px' }}>
          <text className="MetricCard3D__label">CUSTOM ALERT TRIGGERED</text>
          <text className="MetricCard3D__sub">{triggered.join(' • ')}</text>
        </view>
      )}

      <view className="MetricCard3D" style={{ marginBottom: '10px' }}>
        <view className="MetricCard3D__header">
          <text className="MetricCard3D__label">THEME & ACCESSIBILITY</text>
          <view className="UnitChip" bindtap={onToggleReducedMotion}>
            <text className="UnitChip__text">
              Motion: {reducedMotion ? 'Reduced' : '3D'}
            </text>
          </view>
        </view>
        <view className="CityStrip" style={{ marginTop: '8px' }}>
          {THEME_MODES.map((m) => (
            <view
              key={m.value}
              className={`CityPill ${themeMode === m.value ? 'CityPill--active' : ''}`}
              bindtap={() => onChangeThemeMode(m.value)}
            >
              <text className="CityPill__text">{m.label}</text>
            </view>
          ))}
        </view>
      </view>

      <view className="MetricCard3D">
        <text className="MetricCard3D__label">ALERT THRESHOLDS</text>
        <view className="MetricCard3D__details" style={{ marginTop: '8px' }}>
          <view className="MetricCard3D__header">
            <text className="MetricCard3D__sub">
              Rain ≥ {alertThresholds.rainProbability}%
            </text>
            <view className="CityStrip">
              <view
                className="UnitChip"
                bindtap={() =>
                  onUpdateThresholds({
                    ...alertThresholds,
                    rainProbability: Math.max(
                      10,
                      alertThresholds.rainProbability - 10,
                    ),
                  })
                }
              >
                <text className="UnitChip__text">-</text>
              </view>
              <view
                className="UnitChip"
                bindtap={() =>
                  onUpdateThresholds({
                    ...alertThresholds,
                    rainProbability: Math.min(
                      100,
                      alertThresholds.rainProbability + 10,
                    ),
                  })
                }
              >
                <text className="UnitChip__text">+</text>
              </view>
            </view>
          </view>

          <view className="MetricCard3D__header" style={{ marginTop: '6px' }}>
            <text className="MetricCard3D__sub">
              UV Index ≥ {alertThresholds.uvIndex}
            </text>
            <view className="CityStrip">
              <view
                className="UnitChip"
                bindtap={() =>
                  onUpdateThresholds({
                    ...alertThresholds,
                    uvIndex: Math.max(1, alertThresholds.uvIndex - 1),
                  })
                }
              >
                <text className="UnitChip__text">-</text>
              </view>
              <view
                className="UnitChip"
                bindtap={() =>
                  onUpdateThresholds({
                    ...alertThresholds,
                    uvIndex: Math.min(15, alertThresholds.uvIndex + 1),
                  })
                }
              >
                <text className="UnitChip__text">+</text>
              </view>
            </view>
          </view>

          <view className="MetricCard3D__header" style={{ marginTop: '6px' }}>
            <text className="MetricCard3D__sub">
              US AQI ≥ {alertThresholds.aqi}
            </text>
            <view className="CityStrip">
              <view
                className="UnitChip"
                bindtap={() =>
                  onUpdateThresholds({
                    ...alertThresholds,
                    aqi: Math.max(25, alertThresholds.aqi - 25),
                  })
                }
              >
                <text className="UnitChip__text">-</text>
              </view>
              <view
                className="UnitChip"
                bindtap={() =>
                  onUpdateThresholds({
                    ...alertThresholds,
                    aqi: Math.min(300, alertThresholds.aqi + 25),
                  })
                }
              >
                <text className="UnitChip__text">+</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
  );
}
