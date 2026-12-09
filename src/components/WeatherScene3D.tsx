import type { WeatherVisualKind } from '../types/weather.js';

interface WeatherScene3DProps {
  visual: WeatherVisualKind;
}

export function WeatherScene3D({ visual }: WeatherScene3DProps) {
  const showSun = visual === 'sun' || visual === 'partly-cloudy-day';
  const showMoon = visual === 'moon' || visual === 'partly-cloudy-night';
  const showCloud =
    visual === 'partly-cloudy-day' ||
    visual === 'partly-cloudy-night' ||
    visual === 'cloud' ||
    visual === 'rain' ||
    visual === 'storm' ||
    visual === 'snow' ||
    visual === 'fog';
  const showRain = visual === 'rain' || visual === 'storm';
  const showSnow = visual === 'snow';
  const showStorm = visual === 'storm';
  const showFog = visual === 'fog';

  return (
    <view className="Scene3D">
      <view className="Scene3D-ring" />

      {showSun && (
        <view className="Scene3D-sunWrap">
          <view className="Scene3D-sunHalo" />
          <view className="Scene3D-sunOrb">
            <view className="Scene3D-orbHighlight" />
          </view>
        </view>
      )}

      {showMoon && (
        <view className="Scene3D-moonWrap">
          <view className="Scene3D-moonHalo" />
          <view className="Scene3D-moonOrb">
            <view className="Scene3D-moonCrater Scene3D-moonCrater--1" />
            <view className="Scene3D-moonCrater Scene3D-moonCrater--2" />
            <view className="Scene3D-orbHighlight" />
          </view>
        </view>
      )}

      {showCloud && (
        <view
          className={`Scene3D-cloud ${
            showStorm ? 'Scene3D-cloud--dark' : ''
          }`}
        >
          <view className="Scene3D-cloudPuff Scene3D-cloudPuff--left" />
          <view className="Scene3D-cloudPuff Scene3D-cloudPuff--center" />
          <view className="Scene3D-cloudPuff Scene3D-cloudPuff--right" />
          <view className="Scene3D-cloudBase" />
        </view>
      )}

      {showRain && (
        <view className="Scene3D-particles">
          <view className="Scene3D-drop Scene3D-drop--1" />
          <view className="Scene3D-drop Scene3D-drop--2" />
          <view className="Scene3D-drop Scene3D-drop--3" />
          <view className="Scene3D-drop Scene3D-drop--4" />
        </view>
      )}

      {showSnow && (
        <view className="Scene3D-particles">
          <view className="Scene3D-flake Scene3D-flake--1" />
          <view className="Scene3D-flake Scene3D-flake--2" />
          <view className="Scene3D-flake Scene3D-flake--3" />
          <view className="Scene3D-flake Scene3D-flake--4" />
        </view>
      )}

      {showStorm && <view className="Scene3D-bolt" />}

      {showFog && (
        <view className="Scene3D-fogWrap">
          <view className="Scene3D-fogBar Scene3D-fogBar--1" />
          <view className="Scene3D-fogBar Scene3D-fogBar--2" />
        </view>
      )}
    </view>
  );
}
