import { WeatherScene3D } from './WeatherScene3D.js';

interface SplashScreen3DProps {
  statusText: string;
  onEnter: () => void;
}

export function SplashScreen3D({ statusText, onEnter }: SplashScreen3DProps) {
  return (
    <view className="WeatherRoot Theme--clear-day SplashRoot">
      <view className="AtmosphereGlow AtmosphereGlow--top" />
      <view className="AtmosphereGlow AtmosphereGlow--bottom" />

      <view className="SplashStage">
        <view className="SplashCard3D">
          <view className="HeroCard3D-gloss" />

          <view className="SplashSceneWrap">
            <WeatherScene3D visual="partly-cloudy-day" />
          </view>

          <text className="SplashTitle">Lynx Weather 3D</text>
          <text className="SplashSubtitle">
            Real-Time Atmospheric Telemetry
          </text>

          <view className="SplashProgressTrack">
            <view className="SplashProgressFill" />
          </view>

          <text className="SplashStatus">{statusText}</text>

          <view className="SplashEnterBtn3D" bindtap={onEnter}>
            <text className="SplashEnterBtn3D-text">Enter App →</text>
          </view>
        </view>
      </view>
    </view>
  );
}
