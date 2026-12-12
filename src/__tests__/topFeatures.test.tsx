import '@testing-library/jest-dom';
import { fireEvent, render } from '@lynx-js/react/testing-library';
import { afterEach, beforeEach, expect, test } from '@rstest/core';

import { App } from '../App.js';
import {
  clearPreferences,
  loadPreferences,
  savePreferences,
} from '../services/preferencesStorage.js';
import { PRESET_CITIES } from '../services/weatherApi.js';
import { clearWeatherCaches } from '../services/weatherCache.js';
import {
  buildLifestyleInsights,
  getMoonPhaseInfo,
  getSolarPhotographyInfo,
} from '../utils/weatherInsights.js';
import { createOpenMeteoMockFetch } from './testHelpers.js';

const originalFetch = globalThis.fetch;

beforeEach(() => {
  clearPreferences();
  clearWeatherCaches();
  globalThis.fetch = createOpenMeteoMockFetch();
});

afterEach(() => {
  clearPreferences();
  clearWeatherCaches();
  globalThis.fetch = originalFetch;
});

test('persists and restores user preferences across app mounts', async () => {
  const first = render(<App splashDurationMs={0} />);

  fireEvent.tap(await first.findByText('°C'));
  expect(await first.findByText('°F')).toBeInTheDocument();

  fireEvent.tap(await first.findByText('km/h'));
  expect(await first.findByText('mph')).toBeInTheDocument();

  fireEvent.tap(await first.findByText('12H'));
  expect(await first.findByText('24H')).toBeInTheDocument();

  fireEvent.tap(await first.findByText('Next ›'));
  expect(await first.findByText('Japan')).toBeInTheDocument();

  first.unmount();

  const second = render(<App splashDurationMs={0} />);
  expect(await second.findByText('°F')).toBeInTheDocument();
  expect(await second.findByText('mph')).toBeInTheDocument();
  expect(await second.findByText('24H')).toBeInTheDocument();
  expect(await second.findByText('Japan')).toBeInTheDocument();
});

test('sanitizes invalid persisted city coordinates safely', () => {
  savePreferences({
    tempUnit: 'F',
    windUnit: 'mph',
    use24Hour: true,
    activeCityId: 'tokyo',
    savedCities: [
      PRESET_CITIES[1],
      {
        id: 'bad',
        name: 'Invalid',
        country: 'Nowhere',
        latitude: 999,
        longitude: 0,
      },
    ],
  });

  const loaded = loadPreferences();
  expect(loaded.tempUnit).toBe('F');
  expect(loaded.windUnit).toBe('mph');
  expect(loaded.use24Hour).toBe(true);
  expect(loaded.savedCities?.length).toBe(1);
  expect(loaded.savedCities?.[0].id).toBe('tokyo');
});

test('navigates saved cities via swipe deck pager controls', async () => {
  const { findByText } = render(<App splashDurationMs={0} />);

  expect(await findByText('United States')).toBeInTheDocument();
  expect(await findByText('Swipe ⇄ • 1/4')).toBeInTheDocument();

  fireEvent.tap(await findByText('Next ›'));
  expect(await findByText('Japan')).toBeInTheDocument();
  expect(await findByText('Swipe ⇄ • 2/4')).toBeInTheDocument();

  fireEvent.tap(await findByText('‹ Prev'));
  expect(await findByText('United States')).toBeInTheDocument();
  expect(await findByText('Swipe ⇄ • 1/4')).toBeInTheDocument();
});

test('renders lifestyle, outfit, moon phase, golden hour, and 24-hour trend charts', async () => {
  const { findByText, findAllByText } = render(<App splashDurationMs={0} />);

  expect(await findByText('LIFESTYLE & OUTFIT')).toBeInTheDocument();
  expect(await findByText('WHAT TO WEAR')).toBeInTheDocument();
  expect(await findByText('OUTDOOR RUN')).toBeInTheDocument();
  expect(await findByText('DRIVING')).toBeInTheDocument();
  expect(await findByText('STARGAZING')).toBeInTheDocument();

  expect(await findByText('MOON PHASE & GOLDEN HOUR')).toBeInTheDocument();
  expect(await findByText('AM GOLDEN HOUR')).toBeInTheDocument();
  expect(await findByText('PM GOLDEN HOUR')).toBeInTheDocument();
  expect(await findByText('BLUE HOUR')).toBeInTheDocument();

  expect(await findByText('24-HOUR TRENDS')).toBeInTheDocument();
  expect(await findByText('24H RANGE')).toBeInTheDocument();
  expect(await findByText('PEAK RAIN')).toBeInTheDocument();

  // Switch chart modes
  fireEvent.tap(await findByText('Temp'));
  const rainMatches = await findAllByText('Rain');
  fireEvent.tap(rainMatches[0]);
  fireEvent.tap(await findByText('Both'));

  // Expand What to Wear card
  fireEvent.tap(await findByText('WHAT TO WEAR'));
  expect(await findByText(/humidity and .* wind\./)).toBeInTheDocument();
});

test('computes moon phase, golden hour windows, and lifestyle insights accurately', () => {
  const fullMoonDate = new Date('2000-01-21T04:40:00Z');
  const moon = getMoonPhaseInfo(fullMoonDate);
  expect(moon.name).toBe('Full Moon');
  expect(moon.illumination).toBeGreaterThanOrEqual(95);

  const photo = getSolarPhotographyInfo(
    '2026-12-11T06:30',
    '2026-12-11T18:00',
  );
  expect(photo.daylightDuration).toBe('11h 30m');
  expect(photo.morningGoldenHour).toBe('6:30 AM – 7:30 AM');
  expect(photo.eveningGoldenHour).toBe('5:00 PM – 6:00 PM');
  expect(photo.eveningBlueHour).toBe('6:00 PM – 6:30 PM');

  const stormyInsights = buildLifestyleInsights(
    {
      temperature: 10,
      apparentTemperature: 7,
      humidity: 85,
      isDay: true,
      precipitation: 4.5,
      weatherCode: 95,
      cloudCover: 95,
      pressureMsl: 1002,
      windSpeed: 30,
      windDirection: 180,
      windGusts: 52,
      uvIndex: 2,
      visibilityMeters: 1500,
      time: '2026-12-11T14:00',
    },
    undefined,
    { usAqi: 40, pm25: 10, pm10: 18, ozone: 30, no2: 12 },
    fullMoonDate,
  );

  expect(stormyInsights.outfit.headline).toBe('Warm Coat & Layers');
  expect(stormyInsights.outfit.tags).toContain('☔ Umbrella');
  expect(
    stormyInsights.indices.find((i) => i.id === 'outdoor')?.status,
  ).toBe('Poor');
  expect(
    stormyInsights.indices.find((i) => i.id === 'driving')?.status,
  ).toBe('Caution');
  expect(
    stormyInsights.indices.find((i) => i.id === 'stargazing')?.status,
  ).toBe('Poor');
});

test('shows strict live error and retry UI instead of mock data when offline', async () => {
  globalThis.fetch = (() =>
    Promise.reject(new Error('Network offline'))) as typeof fetch;

  const { findByText, queryByText } = render(<App splashDurationMs={0} />);

  expect(await findByText('Live Weather Unavailable')).toBeInTheDocument();
  expect(await findByText('OFFLINE')).toBeInTheDocument();
  expect(queryByText('OFFLINE DEMO')).not.toBeInTheDocument();

  // Restore live network and retry
  globalThis.fetch = createOpenMeteoMockFetch();
  fireEvent.tap(await findByText('↻ Retry Live Sync'));

  expect(await findByText('LIVE')).toBeInTheDocument();
  expect(await findByText('LIFESTYLE & OUTFIT')).toBeInTheDocument();
});
