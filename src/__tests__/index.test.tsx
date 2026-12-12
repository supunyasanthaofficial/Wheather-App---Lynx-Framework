import '@testing-library/jest-dom';
import { fireEvent, render } from '@lynx-js/react/testing-library';
import { afterEach, beforeEach, expect, test } from '@rstest/core';

import { App } from '../App.js';
import { clearPreferences } from '../services/preferencesStorage.js';
import { clearWeatherCaches } from '../services/weatherCache.js';
import {
  buildWeatherAdvisory,
  formatTemp,
  formatWind,
  formatZonedTime,
  getAqiInfo,
  getCompassDirection,
  getUvInfo,
} from '../utils/weatherCodes.js';
import { createOpenMeteoMockFetch } from './testHelpers.js';

const originalFetch = globalThis.fetch;

beforeEach(() => {
  clearPreferences();
  clearWeatherCaches();
  globalThis.fetch = createOpenMeteoMockFetch();
});

afterEach(() => {
  clearWeatherCaches();
  globalThis.fetch = originalFetch;
});

test('shows 3D splash screen first and enters weather dashboard on tap', async () => {
  const { findByText, findAllByText } = render(<App />);

  expect(await findByText('Lynx Weather 3D')).toBeInTheDocument();
  expect(
    await findByText('Real-Time Atmospheric Telemetry'),
  ).toBeInTheDocument();

  const enterBtn = await findByText('Enter App →');
  fireEvent.tap(enterBtn);

  const cityMatches = await findAllByText('San Francisco');
  expect(cityMatches.length).toBeGreaterThan(0);
});

test('renders 3D weather dashboard sections and default city', async () => {
  const { findByText, findAllByText } = render(<App splashDurationMs={0} />);

  const cityMatches = await findAllByText('San Francisco');
  expect(cityMatches.length).toBeGreaterThan(0);

  expect(await findByText('WORLD CLOCK')).toBeInTheDocument();
  expect(await findByText('24-HOUR FORECAST')).toBeInTheDocument();
  expect(await findByText('7-DAY OUTLOOK')).toBeInTheDocument();
  expect(await findByText('ATMOSPHERIC TELEMETRY')).toBeInTheDocument();
  expect(await findByText('AIR QUALITY (US AQI)')).toBeInTheDocument();

  const clockToggle = await findByText('12H');
  fireEvent.tap(clockToggle);
  expect(await findByText('24H')).toBeInTheDocument();
});

test('toggles temperature and wind units and cycles 3D hero tilt', async () => {
  const { findByText } = render(<App splashDurationMs={0} />);

  const tempToggle = await findByText('°C');
  fireEvent.tap(tempToggle);
  expect(await findByText('°F')).toBeInTheDocument();

  const windToggle = await findByText('km/h');
  fireEvent.tap(windToggle);
  expect(await findByText('mph')).toBeInTheDocument();

  const tiltLabel = await findByText('3D Center ↻');
  fireEvent.tap(tiltLabel);
  expect(await findByText('3D Left ↻')).toBeInTheDocument();

  const liveDetailsBtn = await findByText('Live Details ⇄');
  fireEvent.tap(liveDetailsBtn);
  expect(await findByText('PRECIPITATION')).toBeInTheDocument();

  const aqiTitle = await findByText('AIR QUALITY (US AQI)');
  fireEvent.tap(aqiTitle);
  expect(await findByText(/Fine particulates \(PM2\.5\)/)).toBeInTheDocument();
});

test('switches saved cities, shows My Location chip, and opens locations modal', async () => {
  const { findByText, findAllByText } = render(<App splashDurationMs={0} />);

  expect(await findByText('📍 My Location')).toBeInTheDocument();

  const tokyoMatches = await findAllByText('Tokyo');
  fireEvent.tap(tokyoMatches[0]);
  expect(await findByText('Japan')).toBeInTheDocument();

  const addSearch = await findByText('+ Search');
  fireEvent.tap(addSearch);
  expect(await findByText('Locations')).toBeInTheDocument();
  expect(await findByText('📍 Use My Real Location')).toBeInTheDocument();
});

test('navigates between app routes via the bottom navigation bar', async () => {
  const { findByText, queryByText } = render(<App splashDurationMs={0} />);

  const forecastTab = await findByText('Forecast');
  fireEvent.tap(forecastTab);
  expect(await findByText('24-HOUR FORECAST')).toBeInTheDocument();
  expect(await findByText('7-DAY OUTLOOK')).toBeInTheDocument();
  expect(queryByText('ATMOSPHERIC TELEMETRY')).not.toBeInTheDocument();

  const clockTab = await findByText('Clock');
  fireEvent.tap(clockTab);
  expect(await findByText('WORLD CLOCK')).toBeInTheDocument();
  expect(queryByText('7-DAY OUTLOOK')).not.toBeInTheDocument();

  const metricsTab = await findByText('Metrics');
  fireEvent.tap(metricsTab);
  expect(await findByText('ATMOSPHERIC TELEMETRY')).toBeInTheDocument();

  const citiesTab = await findByText('Cities');
  fireEvent.tap(citiesTab);
  expect(await findByText('Locations')).toBeInTheDocument();

  const doneBtn = await findByText('Done');
  fireEvent.tap(doneBtn);
  expect(await findByText('WORLD CLOCK')).toBeInTheDocument();
});

test('weather helper utilities convert units and classify metrics accurately', () => {
  expect(formatTemp(20, 'C')).toBe('20°');
  expect(formatTemp(20, 'F')).toBe('68°');
  expect(formatWind(100, 'kmh')).toBe('100 km/h');
  expect(formatWind(100, 'mph')).toBe('62 mph');
  expect(getCompassDirection(0)).toBe('N');
  expect(getCompassDirection(90)).toBe('E');
  expect(getAqiInfo(25).label).toBe('Good');
  expect(getUvInfo(9).label).toBe('Very High');
  expect(
    formatZonedTime(new Date('2026-12-02T12:30:45Z'), 'UTC', true),
  ).toBe('12:30:45');

  const stormAdvisory = buildWeatherAdvisory(
    {
      temperature: 20,
      apparentTemperature: 20,
      humidity: 80,
      isDay: true,
      precipitation: 5,
      weatherCode: 95,
      cloudCover: 90,
      pressureMsl: 1002,
      windSpeed: 20,
      windDirection: 180,
      windGusts: 35,
      uvIndex: 2,
      visibilityMeters: 6000,
      time: '2026-12-02T12:00',
    },
    { usAqi: 30, pm25: 8, pm10: 14, ozone: 30, no2: 10 },
  );
  expect(stormAdvisory?.title).toBe('Thunderstorm Advisory');
});
