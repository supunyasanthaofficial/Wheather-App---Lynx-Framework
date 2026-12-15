import { useState } from '@lynx-js/react';

import type {
  AirQualityData,
  CurrentWeather,
  DailyForecastItem,
} from '../types/weather.js';
import { buildLifestyleInsights } from '../utils/weatherInsights.js';

interface LifestyleInsights3DProps {
  current: CurrentWeather;
  today?: DailyForecastItem;
  airQuality: AirQualityData;
}

export function LifestyleInsights3D({
  current,
  today,
  airQuality,
}: LifestyleInsights3DProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const insights = buildLifestyleInsights(current, today, airQuality);

  const toggleCard = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <view className="Section3D">
      <view className="Section3D-header">
        <text className="Section3D-title">LIFESTYLE & OUTFIT</text>
        <text className="Section3D-subtitle">Tap any card for tips</text>
      </view>

      {/* Featured What-to-Wear 3D Card */}
      <view
        className={`MetricCard3D MetricCard3D--wide OutfitCard3D ${
          expandedId === 'outfit' ? 'MetricCard3D--active' : ''
        }`}
        bindtap={() => toggleCard('outfit')}
      >
        <view className="MetricCard3D-head">
          <text className="MetricCard3D-label">WHAT TO WEAR</text>
          <text className="OutfitCard3D-icon">{insights.outfit.icon}</text>
        </view>

        <text className="OutfitCard3D-headline">{insights.outfit.headline}</text>
        <text className="OutfitCard3D-summary">{insights.outfit.summary}</text>

        <view className="OutfitTagsRow">
          {insights.outfit.tags.map((tag) => (
            <view key={tag} className="OutfitTag3D">
              <text className="OutfitTag3D-text">{tag}</text>
            </view>
          ))}
        </view>

        {expandedId === 'outfit' && (
          <view className="MetricCard3D-drawer">
            <text className="MetricCard3D-drawerText">
              {insights.outfit.detail}
            </text>
          </view>
        )}
      </view>

      {/* 3-Column / Stacked Lifestyle Indices */}
      <view className="LifestyleGrid3D">
        {insights.indices.map((item) => {
          const isOpen = expandedId === item.id;
          return (
            <view
              key={item.id}
              className={`MetricCard3D LifestyleCard3D ${
                isOpen ? 'MetricCard3D--active' : ''
              }`}
              bindtap={() => toggleCard(item.id)}
            >
              <view className="MetricCard3D-head">
                <text className="LifestyleCard3D-icon">{item.icon}</text>
                <view
                  className="MetricCard3D-chip"
                  style={{ borderColor: item.color }}
                >
                  <text
                    className="MetricCard3D-chipText"
                    style={{ color: item.color }}
                  >
                    {item.status}
                  </text>
                </view>
              </view>

              <text className="MetricCard3D-label">{item.label}</text>
              <text className="LifestyleCard3D-summary">{item.summary}</text>

              {isOpen && (
                <view className="MetricCard3D-drawer">
                  <text className="MetricCard3D-drawerText">{item.detail}</text>
                </view>
              )}
            </view>
          );
        })}
      </view>
    </view>
  );
}
