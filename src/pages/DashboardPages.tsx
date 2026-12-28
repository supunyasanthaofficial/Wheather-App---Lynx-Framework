import type { ReactNode } from '@lynx-js/react';

import { AdvisoryBanner } from '../components/AdvisoryBanner.js';
import { AppShell } from '../components/AppShell.js';
import { CityComparison3D } from '../components/CityComparison3D.js';
import { CitySearchModal } from '../components/CitySearchModal.js';
import { CitySwipeDeck } from '../components/CitySwipeDeck.js';
import { DailyForecast } from '../components/DailyForecast.js';
import { HeroCard3D } from '../components/HeroCard3D.js';
import { HistoricalComparison3D } from '../components/HistoricalComparison3D.js';
import { HourlyCharts3D } from '../components/HourlyCharts3D.js';
import { HourlyForecast } from '../components/HourlyForecast.js';
import { LifestyleInsights3D } from '../components/LifestyleInsights3D.js';
import { LiveStateCard3D } from '../components/LiveStateCard3D.js';
import { MetricsGrid3D } from '../components/MetricsGrid3D.js';
import { PreferencesPanel3D } from '../components/PreferencesPanel3D.js';
import { RadarPreview3D } from '../components/RadarPreview3D.js';
import { WorldClock3D } from '../components/WorldClock3D.js';
import { useWeather } from '../context/WeatherContext.js';
import { useNavigate } from '../router/LynxRouter.js';

function PageShell({ children }: { children: ReactNode }) {
  const weather = useWeather();
  return (
    <AppShell
      theme={weather.theme}
      bundle={weather.bundle}
      error={weather.error}
      lastUpdatedText={weather.lastUpdatedText}
      activeCity={weather.activeCity}
      savedCities={weather.savedCities}
      loading={weather.loading}
      locating={weather.locating}
      tempUnit={weather.tempUnit}
      windUnit={weather.windUnit}
      onSelectCity={weather.handleSelectCity}
      onDetectLocation={() => void weather.handleDetectLocation()}
      onRefresh={weather.refreshWeather}
      onToggleTempUnit={weather.toggleTempUnit}
      onToggleWindUnit={weather.toggleWindUnit}
    >
      {children}
    </AppShell>
  );
}

export function HomePage() {
  const weather = useWeather();
  const { bundle } = weather;

  return (
    <PageShell>
      {!bundle ? (
        <LiveStateCard3D
          cityName={weather.activeCity.name}
          loading={weather.loading}
          error={weather.error}
          onRetry={weather.refreshWeather}
        />
      ) : (
        <>
          <AdvisoryBanner
            advisory={weather.advisory}
            dismissed={weather.advisoryDismissed}
            onDismiss={weather.dismissAdvisory}
          />
          <CitySwipeDeck
            cities={weather.savedCities}
            activeCity={weather.activeCity}
            onSelectCity={weather.handleSelectCity}
            onSwipeStep={weather.handleSwipeCity}
          >
            <HeroCard3D
              current={bundle.current}
              today={weather.today}
              timezone={bundle.location.timezone}
              tempUnit={weather.tempUnit}
              windUnit={weather.windUnit}
            />
          </CitySwipeDeck>
          <LifestyleInsights3D
            current={bundle.current}
            today={weather.today}
            airQuality={bundle.airQuality}
          />
          <WorldClock3D
            activeCity={weather.activeCity}
            cities={weather.savedCities}
            use24Hour={weather.use24Hour}
            onToggle24Hour={weather.toggleUse24Hour}
            onSelectCity={weather.handleSelectCity}
          />
          <HourlyCharts3D
            hourly={bundle.hourly}
            tempUnit={weather.tempUnit}
          />
          <HourlyForecast
            hourly={bundle.hourly}
            tempUnit={weather.tempUnit}
            windUnit={weather.windUnit}
          />
          <DailyForecast
            daily={bundle.daily}
            tempUnit={weather.tempUnit}
            windUnit={weather.windUnit}
          />
          <MetricsGrid3D
            current={bundle.current}
            today={weather.today}
            airQuality={bundle.airQuality}
            tempUnit={weather.tempUnit}
            windUnit={weather.windUnit}
          />
        </>
      )}
    </PageShell>
  );
}

export function ForecastPage() {
  const weather = useWeather();
  const { bundle } = weather;

  return (
    <PageShell>
      {!bundle ? (
        <LiveStateCard3D
          cityName={weather.activeCity.name}
          loading={weather.loading}
          error={weather.error}
          onRetry={weather.refreshWeather}
        />
      ) : (
        <>
          <HourlyCharts3D
            hourly={bundle.hourly}
            tempUnit={weather.tempUnit}
          />
          <HourlyForecast
            hourly={bundle.hourly}
            tempUnit={weather.tempUnit}
            windUnit={weather.windUnit}
          />
          <DailyForecast
            daily={bundle.daily}
            tempUnit={weather.tempUnit}
            windUnit={weather.windUnit}
          />
          <HistoricalComparison3D
            historical={bundle.historical}
            today={weather.today}
            tempUnit={weather.tempUnit}
          />
          <RadarPreview3D
            latitude={weather.activeCity.latitude}
            longitude={weather.activeCity.longitude}
          />
        </>
      )}
    </PageShell>
  );
}

export function ClockPage() {
  const weather = useWeather();
  return (
    <PageShell>
      <WorldClock3D
        activeCity={weather.activeCity}
        cities={weather.savedCities}
        use24Hour={weather.use24Hour}
        onToggle24Hour={weather.toggleUse24Hour}
        onSelectCity={weather.handleSelectCity}
      />
      <CityComparison3D
        savedCities={weather.savedCities}
        tempUnit={weather.tempUnit}
        windUnit={weather.windUnit}
        onSelectCity={weather.handleSelectCity}
      />
    </PageShell>
  );
}

export function TelemetryPage() {
  const weather = useWeather();
  const { bundle } = weather;

  return (
    <PageShell>
      {!bundle ? (
        <LiveStateCard3D
          cityName={weather.activeCity.name}
          loading={weather.loading}
          error={weather.error}
          onRetry={weather.refreshWeather}
        />
      ) : (
        <>
          <LifestyleInsights3D
            current={bundle.current}
            today={weather.today}
            airQuality={bundle.airQuality}
          />
          <MetricsGrid3D
            current={bundle.current}
            today={weather.today}
            airQuality={bundle.airQuality}
            tempUnit={weather.tempUnit}
            windUnit={weather.windUnit}
          />
        </>
      )}
    </PageShell>
  );
}

export function LocationsPage() {
  const weather = useWeather();
  const navigate = useNavigate();

  return (
    <view className={`WeatherRoot Theme--${weather.theme}`}>
      <view className="AtmosphereGlow AtmosphereGlow--top" />
      <view className="AtmosphereGlow AtmosphereGlow--bottom" />
      <CitySearchModal
        visible={true}
        activeCity={weather.activeCity}
        savedCities={weather.savedCities}
        locating={weather.locating}
        onSelectCity={weather.handleSelectCity}
        onToggleSaveCity={weather.handleToggleSaveCity}
        onDetectLocation={() => void weather.handleDetectLocation()}
        onClose={() => navigate('/')}
      />
    </view>
  );
}
