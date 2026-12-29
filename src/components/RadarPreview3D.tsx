import { useEffect, useState } from '@lynx-js/react';

import { fetchJsonWithTimeout } from '../services/httpClient.js';

interface RadarFrame {
  time: number;
  path: string;
}

interface RainViewerResponse {
  host?: string;
  radar?: {
    past?: RadarFrame[];
    nowcast?: RadarFrame[];
  };
}

export function RadarPreview3D({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const [frames, setFrames] = useState<RadarFrame[]>([]);
  const [host, setHost] = useState('https://tilecache.rainviewer.com');
  const [frameIndex, setFrameIndex] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchJsonWithTimeout('https://api.rainviewer.com/public/weather-maps.json')
      .then((raw) => {
        if (cancelled) return;
        const data = raw as RainViewerResponse;
        const past = Array.isArray(data?.radar?.past) ? data.radar.past : [];
        const nowcast = Array.isArray(data?.radar?.nowcast)
          ? data.radar.nowcast
          : [];
        const combined = [...past.slice(-4), ...nowcast.slice(0, 2)];
        if (data?.host) setHost(data.host);
        setFrames(combined);
        setFrameIndex(Math.max(0, past.slice(-4).length - 1));
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [latitude, longitude]);

  const activeFrame = frames[frameIndex];
  const frameTime = activeFrame
    ? new Date(activeFrame.time * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--';

  return (
    <view className="SectionBlock">
      <view className="SectionHeader">
        <text className="SectionHeader__title">PRECIPITATION RADAR</text>
        <text className="SectionHeader__meta">
          {error ? 'Offline' : activeFrame ? `Frame ${frameTime}` : 'Loading...'}
        </text>
      </view>
      <view className="MetricCard3D">
        <view className="MetricCard3D__header">
          <text className="MetricCard3D__label">RAINVIEWER LIVE</text>
          <text className="MetricCard3D__badge">
            {latitude.toFixed(2)}, {longitude.toFixed(2)}
          </text>
        </view>
        <text className="MetricCard3D__sub" style={{ marginTop: '6px' }}>
          {activeFrame
            ? `Tile: ${host}${activeFrame.path}/256/6/${latitude.toFixed(2)}/${longitude.toFixed(2)}/2/1_1.png`
            : 'Fetching radar frames...'}
        </text>
        {frames.length > 1 && (
          <view className="CityStrip" style={{ marginTop: '10px' }}>
            <view
              className="UnitChip"
              bindtap={() =>
                setFrameIndex((i) => (i - 1 + frames.length) % frames.length)
              }
            >
              <text className="UnitChip__text">‹ Prev</text>
            </view>
            <text className="MetricCard3D__sub">
              {frameIndex + 1} / {frames.length}
            </text>
            <view
              className="UnitChip"
              bindtap={() => setFrameIndex((i) => (i + 1) % frames.length)}
            >
              <text className="UnitChip__text">Next ›</text>
            </view>
          </view>
        )}
      </view>
    </view>
  );
}
