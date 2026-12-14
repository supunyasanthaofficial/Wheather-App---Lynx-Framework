import type {
  MoonPhaseInfo,
  SolarPhotographyInfo,
} from '../../utils/weatherInsights.js';

interface AstronomyCard3DProps {
  moonInfo: MoonPhaseInfo;
  photoInfo: SolarPhotographyInfo;
  isActive: boolean;
  onToggle: () => void;
}

export function AstronomyCard3D({
  moonInfo,
  photoInfo,
  isActive,
  onToggle,
}: AstronomyCard3DProps) {
  return (
    <view
      className={`MetricCard3D MetricCard3D--wide ${
        isActive ? 'MetricCard3D--active' : ''
      }`}
      bindtap={onToggle}
    >
      <view className="MetricCard3D-head">
        <text className="MetricCard3D-label">MOON PHASE & GOLDEN HOUR</text>
        <text className="MetricCard3D-sub">
          {photoInfo.daylightDuration} Daylight
        </text>
      </view>

      <view className="AstronomyRow3D">
        <view className="AstronomyMoon3D">
          <text className="AstronomyMoon3D-emoji">{moonInfo.emoji}</text>
          <view className="AstronomyMoon3D-info">
            <text className="AstronomyMoon3D-name">{moonInfo.name}</text>
            <text className="AstronomyMoon3D-meta">
              {`${moonInfo.illumination}% Illuminated • Day ${moonInfo.ageDays}`}
            </text>
          </view>
        </view>
      </view>

      <view className="GoldenHourGrid3D">
        <view className="GoldenHourTile3D">
          <text className="GoldenHourTile3D-k">AM GOLDEN HOUR</text>
          <text className="GoldenHourTile3D-v">
            {photoInfo.morningGoldenHour}
          </text>
        </view>
        <view className="GoldenHourTile3D">
          <text className="GoldenHourTile3D-k">PM GOLDEN HOUR</text>
          <text className="GoldenHourTile3D-v">
            {photoInfo.eveningGoldenHour}
          </text>
        </view>
        <view className="GoldenHourTile3D">
          <text className="GoldenHourTile3D-k">BLUE HOUR</text>
          <text className="GoldenHourTile3D-v">
            {photoInfo.eveningBlueHour}
          </text>
        </view>
      </view>

      {isActive && (
        <view className="MetricCard3D-drawer">
          <text className="MetricCard3D-drawerText">
            {moonInfo.stargazingNote}
          </text>
        </view>
      )}
    </view>
  );
}
