import type { WeatherAdvisory } from '../types/weather.js';

interface AdvisoryBannerProps {
  advisory: WeatherAdvisory | null;
  dismissed: boolean;
  onDismiss: () => void;
}

export function AdvisoryBanner({
  advisory,
  dismissed,
  onDismiss,
}: AdvisoryBannerProps) {
  if (!advisory || dismissed) {
    return null;
  }

  return (
    <view
      className={`Advisory3D Advisory3D--${advisory.level}`}
      bindtap={onDismiss}
    >
      <view className="Advisory3D-head">
        <text className="Advisory3D-title">{advisory.title}</text>
        <text className="Advisory3D-dismiss">Dismiss ✕</text>
      </view>
      <text className="Advisory3D-msg">{advisory.message}</text>
    </view>
  );
}
