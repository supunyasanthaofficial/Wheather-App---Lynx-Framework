import { type ReactNode, useRef } from '@lynx-js/react';

import type { CityLocation } from '../types/weather.js';

interface CitySwipeDeckProps {
  cities: CityLocation[];
  activeCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  onSwipeStep: (direction: 'prev' | 'next') => void;
  children: ReactNode;
}

interface TouchPointLike {
  pageX?: number;
  pageY?: number;
  clientX?: number;
  clientY?: number;
}

interface TouchEventLike {
  touches?: TouchPointLike[];
  changedTouches?: TouchPointLike[];
  detail?: { x?: number; y?: number };
}

const SWIPE_THRESHOLD_PX = 42;

function extractPoint(e: TouchEventLike): { x: number; y: number } | null {
  const touch = e.changedTouches?.[0] ?? e.touches?.[0];
  if (touch) {
    const x = touch.pageX ?? touch.clientX;
    const y = touch.pageY ?? touch.clientY;
    if (typeof x === 'number' && typeof y === 'number') {
      return { x, y };
    }
  }
  if (
    e.detail &&
    typeof e.detail.x === 'number' &&
    typeof e.detail.y === 'number'
  ) {
    return { x: e.detail.x, y: e.detail.y };
  }
  return null;
}

export function CitySwipeDeck({
  cities,
  activeCity,
  onSelectCity,
  onSwipeStep,
  children,
}: CitySwipeDeckProps) {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const orderedCities = cities.some((c) => c.id === activeCity.id)
    ? cities
    : [activeCity, ...cities];
  const activeIndex = Math.max(
    0,
    orderedCities.findIndex((c) => c.id === activeCity.id),
  );
  const canSwipe = orderedCities.length > 1;

  const handleTouchStart = (e: unknown) => {
    touchStartRef.current = extractPoint(e as TouchEventLike);
  };

  const handleTouchEnd = (e: unknown) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !canSwipe) return;

    const end = extractPoint(e as TouchEventLike);
    if (!end) return;

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      onSwipeStep(dx < 0 ? 'next' : 'prev');
    }
  };

  return (
    <view
      className="SwipeDeck3D"
      bindtouchstart={handleTouchStart}
      bindtouchend={handleTouchEnd}
    >
      {children}

      {canSwipe && (
        <view className="SwipePager3D">
          <view
            className="SwipePager3D-btn"
            bindtap={() => onSwipeStep('prev')}
          >
            <text className="SwipePager3D-btnText">‹ Prev</text>
          </view>

          <view className="SwipePager3D-center">
            <view className="SwipePager3D-dots">
              {orderedCities.map((city, idx) => (
                <view
                  key={`dot-${city.id}`}
                  className={`SwipePager3D-dot ${
                    idx === activeIndex ? 'SwipePager3D-dot--active' : ''
                  }`}
                  bindtap={() => onSelectCity(city)}
                />
              ))}
            </view>
            <text className="SwipePager3D-hint">
              {`Swipe ⇄ • ${activeIndex + 1}/${orderedCities.length}`}
            </text>
          </view>

          <view
            className="SwipePager3D-btn"
            bindtap={() => onSwipeStep('next')}
          >
            <text className="SwipePager3D-btnText">Next ›</text>
          </view>
        </view>
      )}
    </view>
  );
}
