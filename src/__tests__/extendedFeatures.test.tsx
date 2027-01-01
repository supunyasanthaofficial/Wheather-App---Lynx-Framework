import '@testing-library/jest-dom';
import { fireEvent, render, waitFor } from '@lynx-js/react/testing-library';
import { afterEach, beforeEach, expect, test } from '@rstest/core';

import { CityComparison3D } from '../components/CityComparison3D.js';
import {
  evaluateThresholdAlerts,
  PreferencesPanel3D,
} from '../components/PreferencesPanel3D.js';
import { latLonToTile, RadarPreview3D } from '../components/RadarPreview3D.js';
import { PollenCard3D } from '../components/telemetry/PollenCard3D.js';
import { PRESET_CITIES } from '../services/weatherApi.js';
import { clearWeatherCaches } from '../services/weatherCache.js';
import type { WeatherBundle } from '../types/weather.js';
import { createOpenMeteoMockFetch } from './testHelpers.js';

const originalFetch = globalThis.fetch;

beforeEach(() => {
  clearWeatherCaches();
});

afterEach(() => {
  clearWeatherCaches();
  globalThis.fetch = originalFetch;
});

test('latLonToTile computes valid slippy-map XYZ coordinates and clamps poles', () => {
  const sf = latLonToTile(37.77, -122.42, 6);
  expect(sf).toEqual({ x: 10, y: 24, z: 6 });

  const northPole = latLonToTile(90, 180, 6);
  expect(northPole.y).toBe(0);
  expect(northPole.x).toBeGreaterThanOrEqual(0);
  expect(northPole.x).toBeLessThan(64);
});

test('RadarPreview3D renders live tile image with XYZ coords and scrubs frames', async () => {
  let indexCalls = 0;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('rainviewer.com/public/weather-maps.json')) {
      indexCalls += 1;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          host: 'https://tilecache.rainviewer.com',
          radar: {
            past: [
              { time: 1700000000, path: '/v2/radar/1700000000' },
              { time: 1700000600, path: '/v2/radar/1700000600' },
            ],
            nowcast: [{ time: 1700001200, path: '/v2/radar/1700001200' }],
          },
        }),
      } as Response;
    }
    throw new Error(`Unexpected URL: ${url}`);
  }) as typeof fetch;

  const { findByText, container } = render(
    <RadarPreview3D latitude={37.77} longitude={-122.42} />,
  );

  await waitFor(() => {
    expect(container.textContent).toContain('z6 • 10/24');
    expect(container.textContent).toContain('2 / 3');
  });

  const img = container.querySelector('image');
  expect(img).not.toBeNull();
  expect(img?.getAttribute('src')).toBe(
    'https://tilecache.rainviewer.com/v2/radar/1700000600/256/6/10/24/2/1_1.png',
  );

  fireEvent.tap(await findByText('Next ›'));
  await waitFor(() => {
    expect(container.textContent).toContain('3 / 3');
  });
  expect(indexCalls).toBe(1);
});

test('PollenCard3D displays peak risk and expands all pollen species on tap', async () => {
  const { findAllByText, findByText, container } = render(
    <PollenCard3D
      pollen={{
        alder: 4,
        birch: 12,
        grass: 64,
        mugwort: 2,
        olive: 1,
        ragweed: 8,
      }}
    />,
  );

  expect(await findByText('POLLEN & ALLERGY')).toBeInTheDocument();
  expect(await findByText('High')).toBeInTheDocument();
  const matches = await findAllByText('64');
  expect(matches.length).toBeGreaterThanOrEqual(1);

  fireEvent.tap(await findByText('POLLEN & ALLERGY'));
  await waitFor(() => {
    expect(container.textContent).toContain(
      'Alder: 4 • Mugwort: 2 • Olive: 1 • Ragweed: 8',
    );
  });
});

test('PreferencesPanel3D evaluates custom alert thresholds and toggles reduced motion', async () => {
  const sampleBundle = {
    current: { uvIndex: 9.2 },
    hourly: [{ precipitationProbability: 82 }],
    airQuality: { usAqi: 120 },
  } as unknown as WeatherBundle;

  const alerts = evaluateThresholdAlerts(sampleBundle, {
    rainProbability: 70,
    uvIndex: 8,
    aqi: 100,
  });
  expect(alerts).toHaveLength(3);

  let toggledMotion = false;
  const { findByText, container } = render(
    <PreferencesPanel3D
      themeMode="auto"
      reducedMotion={false}
      alertThresholds={{ rainProbability: 70, uvIndex: 8, aqi: 100 }}
      bundle={sampleBundle}
      onChangeThemeMode={() => {}}
      onToggleReducedMotion={() => {
        toggledMotion = true;
      }}
      onUpdateThresholds={() => {}}
    />,
  );

  expect(container.textContent).toContain('3 active alert');
  fireEvent.tap(await findByText('3D'));
  expect(toggledMotion).toBe(true);
});

test('CityComparison3D loads saved cities and invokes onSelectCity when tapped', async () => {
  globalThis.fetch = createOpenMeteoMockFetch();
  let selectedId = '';
  const cities = PRESET_CITIES.slice(0, 2);

  const { findByText, container } = render(
    <CityComparison3D
      savedCities={cities}
      tempUnit="C"
      windUnit="kmh"
      onSelectCity={(city) => {
        selectedId = city.id;
      }}
    />,
  );

  await waitFor(() => {
    expect(container.textContent).toContain('2 cities');
  });

  fireEvent.tap(await findByText(cities[1].name));
  expect(selectedId).toBe(cities[1].id);
});
