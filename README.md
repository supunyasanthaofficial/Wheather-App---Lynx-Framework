# Lynx Weather 3D

A cross-platform 3D Weather & Atmospheric Telemetry mobile application built with **ReactLynx**, **Rspeedy**, and **TypeScript**, paired with an optional **Fastify + Redis** Backend-for-Frontend (BFF) proxy for production security and scalability.

## Features

- **3D Splash Screen (`SplashScreen3D`)** — Animated atmospheric launch screen with progress bar, live status text, auto-entry, and an `Enter App →` action.
- **Swipeable 3D Hero Deck (`CitySwipeDeck`, `HeroCard3D` & `WeatherScene3D`)** — Horizontal touch swipe (`bindtouchstart` / `bindtouchend`) and 3D pager bar (`‹ Prev`, pagination dots, `Next ›`) across saved cities, paired with sculpted 3D CSS weather scenes (sun, moon with craters, volumetric clouds, rain, snow, storm lightning, fog), perspective tilt cycling (`3D Center`, `3D Left`, `3D Right`), isolated live local time badge, and tap-to-toggle **Live Details** view.
- **Real-Time Location, City Manager & Persistent Preferences (`CitySearchModal`, `preferencesStorage`)** — Automatic current location detection using GPS (`navigator.geolocation`) + reverse geocoding with IP geolocation fallback, debounced/sanitized global city search, and persistent user preferences (`tempUnit`, `windUnit`, `use24Hour`, `activeCityId`, `savedCities`) via Lynx `NativeLocalStorageModule` / `localStorage` / in-memory fallback.
- **24-Hour Temperature & Rain Trends (`HourlyCharts3D`)** — ReactLynx-native 24-hour trends chart with `Both` / `Temp` / `Rain` mode switching, 24h min–max and peak rain summary pills, scrollable 3D thermal & precipitation bars, and a tap-to-inspect hour bar.
- **24-Hour Hourly & 7-Day Daily Forecasts (`HourlyForecast`, `DailyForecast`)** — Horizontally scrollable 24-hour outlook with tap-to-inspect details, plus 7-day scaled min-to-max temperature range bars with expandable sunrise, sunset, UV max, precipitation sum, and max wind speed rows.
- **Lifestyle & Outfit Insights (`LifestyleInsights3D`)** — Interactive 3D cards for **What to Wear** (with accessory tags) and **Outdoor Run**, **Driving**, and **Stargazing** indices.
- **3D Atmospheric Telemetry Grid (`MetricsGrid3D`)** — Clickable glassmorphic bento cards for:
  - **Air Quality & Pollen** (`AirQualityCard3D`, `PollenCard3D` — US AQI, PM2.5, PM10, O₃, NO₂, plus Grass, Birch, Alder, Mugwort, Olive & Ragweed pollen counts)
  - **UV Index**
  - **Wind Compass & Gusts**
  - **Humidity & Dew Point**
  - **Pressure & Visibility**
  - **Solar Cycle & Moon / Golden Hour** (`AstronomyCard3D` — sunrise/sunset, daylight duration, moon phase & illumination, morning/evening golden hour & blue hour windows)
- **Historical "On This Day" Comparison (`HistoricalComparison3D`)** — Compares today's forecast against the same date 1 year ago via Open-Meteo Archive API.
- **Precipitation Radar (`RadarPreview3D`)** — Interactive RainViewer live radar `<image>` tile viewer using Web Mercator XYZ coordinates (`z/x/y`), cached radar frame index, and frame scrubber on the Forecast page.
- **City Comparison (`CityComparison3D`)** — Side-by-side 3D comparison of saved cities (temperature, condition, AQI, wind) on the Clock page.
- **Custom Alert Thresholds & Accessibility (`PreferencesPanel3D`)** — Configurable Rain %, UV Index, and US AQI alert triggers, plus theme mode (`Auto`, `Day`, `Night`, `Contrast`) and reduced-motion toggle.
- **Real-Time World Clock (`WorldClock3D`)** — Isolated 1-second ticking clocks (`HH:MM:SS`) for the active city and all saved cities, `12H` / `24H` toggle, day/night indicators, and tap-to-switch-city.
- **Strict Real-Time Weather & Auto-Refresh (`LiveStateCard3D`)** — Strict live fetching (`strictLive: true`) that never silently falls back to synthetic mock data; polls live weather every 5 minutes, displays relative update timestamps, `SYNCING` / `LIVE` / `CACHED` / `OFFLINE` badges, and 3D loading/offline retry cards (`↻ Retry Live Sync`).
- **Dynamic Atmospheric Themes & Units** — Adaptive themes (`clear-day`, `clear-night`, `cloudy`, `rain`, `storm`, `snow`, `fog`), dismissible weather advisory banner, and instant `°C` / `°F` and `km/h` / `mph` toggles.

## Security & Scalability

### Client-Side (Lynx App)
- **HTTPS & Host Allowlist (`src/config/security.ts`)** — Blocks non-HTTPS endpoints, embedded URL credentials, and untrusted hosts before `fetch` is invoked.
- **Zero-Trust Runtime Validation (`src/utils/apiValidation.ts`)** — Validates all external weather, air quality, geocoding, and location JSON payloads at runtime before updating UI state.
- **Location Privacy & Input Sanitization** — Rounds coordinates to 2 decimal places (`~1.1 km`) to protect exact user location and improve cache hits; strips control/markup characters and caps search input length (`64` chars) with `300ms` debouncing.
- **Bounded LRU/TTL Cache & Request Deduplication (`src/services/weatherCache.ts`)** — In-memory TTL cache with stale-while-error fallback, LRU eviction, and concurrent in-flight request coalescing.
- **Isolated Clock & Race-Condition Protection** — `useLiveClock` isolates 1-second ticks to clock components (preventing full-app re-renders), while `AbortController` cancels stale city requests on rapid switching.
- **Zero-Dependency ReactLynx Router (`src/router/LynxRouter.tsx`)** — Exact-match `MemoryRouter` with bounded history stack, eliminating external router ReDoS risks and reducing bundle size.

### Backend-for-Frontend (`server/`)
- **Fastify + TypeScript Proxy** — Secured with `@fastify/helmet`, explicit CORS allowlist, sliding-window rate limiting (`@fastify/rate-limit`), Zod validation, PII log redaction, and sanitized error responses.
- **Redis Geo-Grid Caching** — Caches normalized weather payloads by rounded geo-grid cell (`lat.toFixed(2),lon.toFixed(2)`) with `X-Cache`, `X-Geo-Grid`, and CDN `Cache-Control` headers; falls back cleanly to a bounded in-memory cache when `REDIS_URL` is omitted.
- **Observability, Cloud Sync & SSE (`server/src/routes/health.ts`, `server/src/routes/sync.ts`)** — Prometheus `/metrics` endpoint, `x-device-token`-authenticated `GET/PUT /api/v1/preferences/:deviceId` for cross-device preference sync, and `GET /api/v1/weather/stream` for Server-Sent Events (SSE) live weather & heartbeat updates.
- **CI/CD & Dependency Hygiene** — GitHub Actions workflow (`.github/workflows/ci.yml`) running typecheck, unit tests, production builds, `.env` leak checks, and `pnpm audit --audit-level=high`, plus weekly Dependabot updates.

## Tech Stack

<p align="left">
  <a href="https://lynxjs.org/">
    <img src="./src/assets/lynx-logo.png" alt="Lynx Framework" height="48" />
  </a>
  &nbsp;&nbsp;
  <a href="https://lynxjs.org/react/">
    <img src="./src/assets/react-logo.png" alt="ReactLynx" height="48" />
  </a>
</p>

| Category | Technology | Details |
| --- | --- | --- |
| **Framework** | <img src="./src/assets/lynx-logo.png" alt="Lynx" height="20" /> [Lynx](https://lynxjs.org/) | Cross-platform native UI runtime |
| **UI Library** | <img src="./src/assets/react-logo.png" alt="ReactLynx" height="20" /> [ReactLynx](https://lynxjs.org/react/) | `@lynx-js/react` |
| **Routing** | ReactLynx-Native Router | `src/router/LynxRouter.tsx` (`MemoryRouter` + `Routes`) |
| **Build Tool** | [Rspeedy](https://lynxjs.org/rspeedy/) | `@lynx-js/rspeedy` + Rsbuild plugins |
| **BFF Server** | [Fastify](https://fastify.dev/) + [Zod](https://zod.dev/) + [ioredis](https://github.com/redis/ioredis) | Rate-limited geo-grid caching proxy (`server/`) |
| **Language** | TypeScript | Strict mode with `@rsbuild/plugin-type-check` |
| **Testing** | [Rstest](https://rstest.rs/) & [Vitest](https://vitest.dev/) | Lynx component/unit tests + BFF integration tests |
| **CI/CD & Ops** | GitHub Actions, Dependabot, Docker | Automated builds, security audits, and Redis Compose |

### APIs (Free & Keyless)

- [Open-Meteo Forecast API](https://open-meteo.com/)
- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api)
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [BigDataCloud Reverse Geocode API](https://www.bigdatacloud.com/)
- [ipwho.is](https://ipwho.is/) (IP geolocation fallback)

## Project Structure

```text
├── .github/
│   ├── dependabot.yml             # Weekly automated dependency & security PRs
│   └── workflows/
│       └── ci.yml                 # CI pipeline (Lynx app, BFF server, security audit)
├── lynx.config.ts                 # Rspeedy & Lynx plugin configuration
├── rstest.config.ts               # Rstest configuration
├── pnpm-workspace.yaml            # pnpm build-script allowlist
├── src/
│   ├── App.tsx                    # Route-based app entry (MemoryRouter + WeatherProvider)
│   ├── App.css                    # Root stylesheet importing modular domain styles
│   ├── index.tsx                  # App entry point & PUBLIC_BFF_URL initialization
│   ├── styles/
│   │   ├── base.css               # Theme backgrounds, typography, layout, bottom nav
│   │   ├── hero-scene.css         # 3D hero card & sculpted weather scenes
│   │   ├── forecast.css           # 24-hour and 7-day forecast styles
│   │   ├── telemetry.css          # 3D telemetry bento grid styles
│   │   ├── overlays.css           # Splash screen, city search modal, banners
│   │   └── features.css           # Swipe deck, trend charts, lifestyle & live state cards
│   ├── config/
│   │   └── security.ts            # HTTPS/host allowlist, BFF config, input/coord hygiene
│   ├── context/
│   │   └── WeatherContext.tsx     # Shared weather state context & useWeather hook
│   ├── pages/
│   │   └── DashboardPages.tsx     # Route pages (Home, Forecast, Clock, Telemetry, Locations)
│   ├── router/
│   │   └── LynxRouter.tsx         # Zero-dependency ReactLynx-native MemoryRouter
│   ├── assets/
│   │   ├── lynx-logo.png          # Lynx logo asset
│   │   ├── react-logo.png         # React logo asset
│   │   └── arrow.png              # UI arrow asset
│   ├── hooks/
│   │   ├── useLiveClock.ts        # Isolated 1-second clock ticker hook
│   │   └── useWeatherApp.ts       # Weather state, auto-refresh, geolocation, cancellation, units
│   ├── components/
│   │   ├── AppShell.tsx           # Shared 3D layout, header, quick strip, bottom nav
│   │   ├── AdvisoryBanner.tsx     # Dismissible weather advisory banner
│   │   ├── SplashScreen3D.tsx     # 3D animated splash screen
│   │   ├── CitySwipeDeck.tsx      # Horizontal swipeable deck & pager for saved cities
│   │   ├── HeroCard3D.tsx         # Interactive 3D weather hero card
│   │   ├── WeatherScene3D.tsx     # Sculpted 3D weather illustrations
│   │   ├── HourlyCharts3D.tsx     # 24-hour temperature & rain probability charts
│   │   ├── HourlyForecast.tsx     # 24-hour interactive forecast
│   │   ├── DailyForecast.tsx      # 7-day expandable forecast
│   │   ├── LifestyleInsights3D.tsx # Outfit, run, driving, and stargazing cards
│   │   ├── LiveStateCard3D.tsx    # Live sync loading & offline retry cards
│   │   ├── MetricsGrid3D.tsx      # 3D telemetry bento grid
│   │   ├── WorldClock3D.tsx       # Live multi-city world clock
│   │   ├── CityComparison3D.tsx   # Side-by-side saved city weather comparison
│   │   ├── CitySearchModal.tsx    # Debounced city search & saved cities modal
│   │   ├── HistoricalComparison3D.tsx # "On This Day" 1-year-ago weather comparison
│   │   ├── PreferencesPanel3D.tsx # Theme mode, reduced motion & custom alert thresholds
│   │   ├── RadarPreview3D.tsx     # Live RainViewer XYZ radar tile viewer & scrubber
│   │   └── telemetry/
│   │       ├── AirQualityCard3D.tsx # US AQI & pollutant breakdown card
│   │       ├── AstronomyCard3D.tsx  # Moon phase, daylight & golden hour card
│   │       └── PollenCard3D.tsx     # Grass, birch, alder, mugwort, olive & ragweed pollen card
│   ├── services/
│   │   ├── httpClient.ts          # Hardened fetch wrapper with retries & timeouts
│   │   ├── locationService.ts     # GPS & IP geolocation + reverse geocoding
│   │   ├── fallbackWeather.ts     # Offline preset city profiles (non-strict mode)
│   │   ├── preferencesStorage.ts  # Persistent user preferences & saved cities storage
│   │   ├── weatherCache.ts        # Bounded LRU/TTL cache & in-flight deduplication
│   │   └── weatherApi.ts          # Unified weather API facade & optional BFF routing
│   ├── types/
│   │   └── weather.ts             # Weather, forecast, AQI, live source, and theme types
│   ├── utils/
│   │   ├── apiValidation.ts       # Runtime external API payload validators
│   │   ├── wmoCodes.ts            # WMO weather code mappings & visual kinds
│   │   ├── weatherFormatters.ts   # Unit formatting, AQI/UV/time & relative timestamp helpers
│   │   ├── weatherInsights.ts     # Moon phase, golden hour & lifestyle index calculators
│   │   └── weatherCodes.ts        # Barrel re-export for weather utilities
│   └── __tests__/
│       ├── testHelpers.ts         # Shared live-fetch test fixtures & mocks
│       ├── index.test.tsx         # UI, routing, live sync, and weather utility tests
│       ├── securityAndScale.test.tsx # Security, validation, caching, and BFF tests
│       ├── topFeatures.test.tsx   # Swipe deck, persistence, charts & insights tests
│       └── extendedFeatures.test.tsx # Radar tiles, pollen, alerts & comparison tests
├── server/
│   ├── Dockerfile                 # Multi-stage non-root production container
│   ├── docker-compose.yml         # BFF + Redis 7 production stack
│   ├── .env.example               # Documented BFF environment variables
│   └── src/
│       ├── app.ts                 # Fastify composition root
│       ├── cache.ts               # Redis + bounded in-memory fallback cache store
│       ├── config.ts              # Zod-validated environment config
│       ├── upstreamUrls.ts        # Upstream Open-Meteo & BigDataCloud URL builders
│       ├── validation.ts          # Request & upstream Zod schemas + SSRF allowlist
│       ├── weatherService.ts      # Geo-grid caching & deduplicated upstream proxy
│       ├── index.ts               # Graceful-shutdown server entrypoint
│       ├── plugins/
│       │   └── security.ts        # Helmet, CORS, rate limiting & PII log redaction
│       ├── routes/
│       │   ├── health.ts          # /healthz, /readyz & Prometheus /metrics probes
│       │   ├── sync.ts            # Token-protected preferences sync & SSE weather stream
│       │   └── weather.ts         # /api/v1/weather, /search & /reverse-geocode routes
│       └── __tests__/
│           └── app.test.ts        # BFF route, caching, rate-limit, and error tests
└── LICENSE
```

## Getting Started

### Prerequisites

- **Node.js** `>=20.19.0` or `>=22.12.0`
- **pnpm** `12+` (recommended)
- **Lynx Explorer** app on Android/iOS (or emulator) to preview on device
- **Docker** (optional, for running the BFF with Redis)

### 1. Lynx Mobile App

```bash
pnpm install
pnpm run dev
```

Scan the QR code printed in the terminal using **Lynx Explorer** to preview the app live with hot reload.

### 2. Optional BFF Proxy Server (`server/`)

Run locally with zero external dependencies (uses in-memory LRU/TTL cache):

```bash
pnpm --dir server install
pnpm --dir server run dev
```

Or run the full **BFF + Redis** stack via Docker Compose:

```bash
docker compose -f server/docker-compose.yml up --build
```

To point the Lynx app at your BFF instance, set `PUBLIC_BFF_URL` (e.g., `PUBLIC_BFF_URL=http://localhost:8787` for local dev or `https://your-bff-host` in production) — `src/index.tsx` wires it automatically via `configureBffBaseUrl` from `src/config/security.ts`.

### Available Scripts

| Command | Description |
| --- | --- |
| `pnpm run dev` | Start the Rspeedy development server with QR code |
| `pnpm run build` | Build the production Lynx bundle (`dist/main.lynx.bundle`) with type checking |
| `pnpm run preview` | Preview the production build locally |
| `pnpm run test` | Run the Lynx app test suite with Rstest |
| `pnpm --dir server run dev` | Start the Fastify BFF in watch mode (`http://localhost:8787`) |
| `pnpm --dir server run test` | Run the BFF integration test suite with Vitest |
| `pnpm --dir server run build` | Compile the BFF TypeScript build (`server/dist/`) |

## License

This project is licensed under the [MIT License](./LICENSE).
