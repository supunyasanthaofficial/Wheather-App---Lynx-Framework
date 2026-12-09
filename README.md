# Lynx Weather 3D

A cross-platform 3D Weather & Atmospheric Telemetry mobile application built with **ReactLynx**, **Rspeedy**, and **TypeScript**.

## Features

- **3D Splash Screen (`SplashScreen3D`)** — Animated atmospheric launch screen with progress bar, live status text, auto-entry, and an `Enter App →` action.
- **Interactive 3D Hero Card (`HeroCard3D` & `WeatherScene3D`)** — Sculpted 3D CSS weather scenes (sun, moon with craters, volumetric clouds, rain, snow, storm lightning, fog), perspective tilt cycling (`3D Center`, `3D Left`, `3D Right`), live local time badge, and tap-to-toggle **Live Details** view (precipitation, cloud cover, dew point, visibility).
- **Real-Time Location & City Manager (`CitySearchModal`)** — Automatic current location detection using GPS (`navigator.geolocation`) + reverse geocoding with IP geolocation fallback, plus global city search and saved cities switching.
- **24-Hour Hourly Forecast (`HourlyForecast`)** — Horizontally scrollable 24-hour outlook; tap any hour card to inspect condition, feels-like temperature, wind speed, and UV index.
- **7-Day Daily Forecast (`DailyForecast`)** — Scaled min-to-max temperature range bars with expandable rows showing sunrise, sunset, UV max, precipitation sum, and max wind speed.
- **3D Atmospheric Telemetry Grid (`MetricsGrid3D`)** — Clickable glassmorphic bento cards for:
  - **Air Quality** (US AQI, PM2.5, PM10, O₃, NO₂)
  - **UV Index**
  - **Wind Compass & Gusts**
  - **Humidity & Dew Point**
  - **Pressure & Visibility**
  - **Solar Cycle** (sunrise/sunset)
- **Real-Time World Clock (`WorldClock3D`)** — Live 1-second ticking clocks (`HH:MM:SS`) for the active city and all saved cities, `12H` / `24H` toggle, day/night indicators, and tap-to-switch-city.
- **Dynamic Atmospheric Themes & Units** — Adaptive themes (`clear-day`, `clear-night`, `cloudy`, `rain`, `storm`, `snow`, `fog`), dismissible weather advisory banner, and instant `°C` / `°F` and `km/h` / `mph` toggles.
- **Offline Demo Fallback** — Automatic fallback profiles for preset cities (`San Francisco`, `Tokyo`, `London`, `New York`, `Dubai`, `Reykjavik`) with a `LIVE` / `OFFLINE DEMO` status indicator.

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
| **Routing** | [React Router](https://reactrouter.com/) | `react-router` (`MemoryRouter`) |
| **Build Tool** | [Rspeedy](https://lynxjs.org/rspeedy/) | `@lynx-js/rspeedy` + Rsbuild plugins |
| **Language** | TypeScript | Strict mode with `@rsbuild/plugin-type-check` |
| **Testing** | [Rstest](https://rstest.rs/) | `@rstest/core` + `@lynx-js/react/testing-library` |

### APIs (Free & Keyless)

- [Open-Meteo Forecast API](https://open-meteo.com/)
- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api)
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [BigDataCloud Reverse Geocode API](https://www.bigdatacloud.com/)
- [ipwho.is](https://ipwho.is/) (IP geolocation fallback)

## Project Structure

```text
├── lynx.config.ts                 # Rspeedy & Lynx plugin configuration
├── rstest.config.ts               # Rstest configuration
├── src/
│   ├── App.tsx                    # Route-based app entry (MemoryRouter + Routes)
│   ├── App.css                    # 3D perspective, glassmorphism, and theme styles
│   ├── index.tsx                  # App entry point
│   ├── assets/
│   │   ├── lynx-logo.png          # Lynx logo asset
│   │   ├── react-logo.png         # React logo asset
│   │   └── arrow.png              # UI arrow asset
│   ├── hooks/
│   │   └── useWeatherApp.ts       # Weather state, geolocation, clock, and units hook
│   ├── components/
│   │   ├── AppShell.tsx           # Shared 3D layout, header, quick strip, bottom nav
│   │   ├── AdvisoryBanner.tsx     # Dismissible weather advisory banner
│   │   ├── SplashScreen3D.tsx     # 3D animated splash screen
│   │   ├── HeroCard3D.tsx         # Interactive 3D weather hero card
│   │   ├── WeatherScene3D.tsx     # Sculpted 3D weather illustrations
│   │   ├── HourlyForecast.tsx     # 24-hour interactive forecast
│   │   ├── DailyForecast.tsx      # 7-day expandable forecast
│   │   ├── MetricsGrid3D.tsx      # 6-card 3D telemetry bento grid
│   │   ├── WorldClock3D.tsx       # Live multi-city world clock
│   │   └── CitySearchModal.tsx    # City search & saved cities modal
│   ├── services/
│   │   └── weatherApi.ts          # API client, geolocation, and offline fallback
│   ├── types/
│   │   └── weather.ts             # Weather, forecast, AQI, and theme types
│   ├── utils/
│   │   └── weatherCodes.ts        # WMO codes, unit formatting, AQI/UV/time helpers
│   └── __tests__/
│       └── index.test.tsx         # Unit & component tests
└── LICENSE
```

## Getting Started

### Prerequisites

- **Node.js** `>=20.19.0` or `>=22.12.0`
- **pnpm** (recommended) or npm
- **Lynx Explorer** app on Android/iOS (or emulator) to preview on device

### Installation

```bash
pnpm install
```

### Run Development Server

```bash
pnpm run dev
```

Scan the QR code printed in the terminal using **Lynx Explorer** to preview the app live with hot reload.

### Available Scripts

| Command | Description |
| --- | --- |
| `pnpm run dev` | Start the Rspeedy development server with QR code |
| `pnpm run build` | Build the production Lynx bundle (`dist/main.lynx.bundle`) with type checking |
| `pnpm run preview` | Preview the production build locally |
| `pnpm run test` | Run the test suite with Rstest |

## License

This project is licensed under the [MIT License](./LICENSE).
