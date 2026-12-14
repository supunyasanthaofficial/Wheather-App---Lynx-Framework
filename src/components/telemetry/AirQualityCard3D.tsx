import type { AirQualityData } from '../../types/weather.js';
import { getAqiInfo } from '../../utils/weatherFormatters.js';

interface AirQualityCard3DProps {
  airQuality: AirQualityData;
  isActive: boolean;
  onToggle: () => void;
}

export function AirQualityCard3D({
  airQuality,
  isActive,
  onToggle,
}: AirQualityCard3DProps) {
  const aqiInfo = getAqiInfo(airQuality.usAqi);

  return (
    <view
      className={`MetricCard3D MetricCard3D--wide ${
        isActive ? 'MetricCard3D--active' : ''
      }`}
      bindtap={onToggle}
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

      {isActive && (
        <view className="MetricCard3D-drawer">
          <text className="MetricCard3D-drawerText">
            Fine particulates (PM2.5) at {airQuality.pm25} µg/m³. Tap again to
            collapse.
          </text>
        </view>
      )}
    </view>
  );
}
