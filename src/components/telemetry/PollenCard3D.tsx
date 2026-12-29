import { useState } from '@lynx-js/react';

import type { PollenData } from '../../types/weather.js';

interface PollenCard3DProps {
  pollen?: PollenData;
}

function getPollenRisk(maxGrains: number): { label: string; color: string } {
  if (maxGrains <= 10) return { label: 'Low', color: '#38ef7d' };
  if (maxGrains <= 50) return { label: 'Moderate', color: '#ffd166' };
  if (maxGrains <= 150) return { label: 'High', color: '#ff9f43' };
  return { label: 'Very High', color: '#ff5c7a' };
}

export function PollenCard3D({ pollen }: PollenCard3DProps) {
  const [expanded, setExpanded] = useState(false);

  if (!pollen) {
    return null;
  }

  const peak = Math.max(
    pollen.grass,
    pollen.birch,
    pollen.ragweed,
    pollen.alder,
    pollen.mugwort,
    pollen.olive,
  );
  const risk = getPollenRisk(peak);

  return (
    <view
      className={`MetricCard3D ${expanded ? 'MetricCard3D--expanded' : ''}`}
      bindtap={() => setExpanded((prev) => !prev)}
    >
      <view className="MetricCard3D__header">
        <text className="MetricCard3D__label">POLLEN & ALLERGY</text>
        <text className="MetricCard3D__badge" style={{ color: risk.color }}>
          {risk.label}
        </text>
      </view>
      <text className="MetricCard3D__value">{peak}</text>
      <text className="MetricCard3D__sub">
        Peak grains/m³ • Grass {pollen.grass} • Birch {pollen.birch}
      </text>
      {expanded && (
        <view className="MetricCard3D__details">
          <text className="MetricCard3D__detailText">
            Alder: {pollen.alder} • Mugwort: {pollen.mugwort} • Olive:{' '}
            {pollen.olive} • Ragweed: {pollen.ragweed} grains/m³
          </text>
        </view>
      )}
    </view>
  );
}
