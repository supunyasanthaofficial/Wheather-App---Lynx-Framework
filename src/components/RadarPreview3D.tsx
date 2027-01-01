import { useEffect, useMemo, useState } from '@lynx-js/react';

import { assertSafeApiUrl, CACHE_CONFIG } from '../config/security.js';
import { fetchJsonWithTimeout } from '../services/httpClient.js';
import { dedupeInFlight, TtlCache } from '../services/weatherCache.js';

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

interface RadarIndex {
  host: string;
  frames: RadarFrame[];
  initialIndex: number;
}

const DEFAULT_RADAR_HOST = 'https://tilecache.rainviewer.com';
const RADAR_INDEX_URL = 'https://api.rainviewer.com/public/weather-maps.json';
const RADAR_ZOOM = 6;
const radarIndexCache = new TtlCache<RadarIndex>(
  2,
  CACHE_CONFIG.weatherTtlMs,
  CACHE_CONFIG.weatherStaleTtlMs,
);

/**
 * Converts geographic coordinates to Web Mercator XYZ slippy-map tile indices.
 */
export function latLonToTile(
  latitude: number,
  longitude: number,
  zoom = RADAR_ZOOM,
): { x: number; y: number; z: number } {
  const n = 2 ** zoom;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, latitude));
  const latRad = (clampedLat * Math.PI) / 180;
  const rawX = Math.floor(((longitude + 180) / 360) * n);
  const x = ((rawX % n) + n) % n;
  const rawY = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) *
      n,
  );
  const y = Math.max(0, Math.min(n - 1, rawY));
  return { x, y, z: zoom };
}

function resolveSafeRadarHost(rawHost: string | undefined): string {
  if (!rawHost) return DEFAULT_RADAR_HOST;
  try {
    return assertSafeApiUrl(rawHost).origin;
  } catch {
    return DEFAULT_RADAR_HOST;
  }
}

async function loadRadarIndex(): Promise<RadarIndex> {
  const cached = radarIndexCache.get('rainviewer');
  if (cached?.isFresh) {
    return cached.value;
  }

  return dedupeInFlight('radar:rainviewer', async () => {
    try {
      const raw = await fetchJsonWithTimeout(RADAR_INDEX_URL);
      const data = raw as RainViewerResponse;
      const past = Array.isArray(data?.radar?.past) ? data.radar.past : [];
      const nowcast = Array.isArray(data?.radar?.nowcast)
        ? data.radar.nowcast
        : [];
      const pastSlice = past.slice(-4);
      const frames = [...pastSlice, ...nowcast.slice(0, 2)].filter(
        (f) => typeof f?.time === 'number' && typeof f?.path === 'string',
      );
      const index: RadarIndex = {
        host: resolveSafeRadarHost(data?.host),
        frames,
        initialIndex: Math.max(0, pastSlice.length - 1),
      };
      radarIndexCache.set('rainviewer', index);
      return index;
    } catch (err) {
      if (cached) return cached.value;
      throw err;
    }
  });
}

export function RadarPreview3D({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const [frames, setFrames] = useState<RadarFrame[]>([]);
  const [host, setHost] = useState(DEFAULT_RADAR_HOST);
  const [frameIndex, setFrameIndex] = useState(0);
  const [error, setError] = useState(false);
  const [tileLoadError, setTileLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadRadarIndex()
      .then((index) => {
        if (cancelled) return;
        setHost(index.host);
        setFrames(index.frames);
        setFrameIndex(index.initialIndex);
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const tile = useMemo(
    () => latLonToTile(latitude, longitude, RADAR_ZOOM),
    [latitude, longitude],
  );

  const activeFrame = frames[frameIndex];
  const tileUrl = activeFrame
    ? `${host}${activeFrame.path}/256/${tile.z}/${tile.x}/${tile.y}/2/1_1.png`
    : null;

  useEffect(() => {
    setTileLoadError(false);
  }, [tileUrl]);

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
            z{tile.z} • {tile.x}/{tile.y}
          </text>
        </view>
        <view className="RadarTileFrame3D">
          {tileUrl && !tileLoadError ? (
            <image
              className="RadarTileImg3D"
              src={tileUrl}
              binderror={() => setTileLoadError(true)}
            />
          ) : (
            <text className="MetricCard3D__sub">
              {error || tileLoadError
                ? 'Radar tile unavailable offline'
                : 'Fetching radar frames...'}
            </text>
          )}
        </view>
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
