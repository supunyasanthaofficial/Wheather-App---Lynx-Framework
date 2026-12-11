import type {
  AirQualityData,
  CurrentWeather,
  DailyForecastItem,
} from '../types/weather.js';

export interface MoonPhaseInfo {
  name: string;
  emoji: string;
  illumination: number;
  ageDays: number;
  stargazingNote: string;
}

export interface SolarPhotographyInfo {
  daylightDuration: string;
  morningGoldenHour: string;
  eveningGoldenHour: string;
  eveningBlueHour: string;
}

export interface OutfitRecommendation {
  headline: string;
  summary: string;
  icon: string;
  tags: string[];
  detail: string;
}

export interface LifestyleIndexItem {
  id: 'outdoor' | 'driving' | 'stargazing';
  label: string;
  icon: string;
  status: 'Great' | 'Good' | 'Fair' | 'Caution' | 'Poor';
  color: string;
  summary: string;
  detail: string;
}

export interface LifestyleInsights {
  outfit: OutfitRecommendation;
  indices: LifestyleIndexItem[];
}

const SYNODIC_MONTH_DAYS = 29.53058867;
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

export function getMoonPhaseInfo(date: Date = new Date()): MoonPhaseInfo {
  const elapsedDays = (date.getTime() - KNOWN_NEW_MOON_MS) / 86_400_000;
  const ageDays =
    ((elapsedDays % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) %
    SYNODIC_MONTH_DAYS;
  const cycleFraction = ageDays / SYNODIC_MONTH_DAYS;
  const illumination = Math.round(
    ((1 - Math.cos(cycleFraction * 2 * Math.PI)) / 2) * 100,
  );

  let name = 'New Moon';
  let emoji = '🌑';
  if (cycleFraction < 0.0625 || cycleFraction >= 0.9375) {
    name = 'New Moon';
    emoji = '🌑';
  } else if (cycleFraction < 0.1875) {
    name = 'Waxing Crescent';
    emoji = '🌒';
  } else if (cycleFraction < 0.3125) {
    name = 'First Quarter';
    emoji = '🌓';
  } else if (cycleFraction < 0.4375) {
    name = 'Waxing Gibbous';
    emoji = '🌔';
  } else if (cycleFraction < 0.5625) {
    name = 'Full Moon';
    emoji = '🌕';
  } else if (cycleFraction < 0.6875) {
    name = 'Waning Gibbous';
    emoji = '🌖';
  } else if (cycleFraction < 0.8125) {
    name = 'Last Quarter';
    emoji = '🌗';
  } else {
    name = 'Waning Crescent';
    emoji = '🌘';
  }

  const stargazingNote =
    illumination <= 25
      ? 'Dark lunar skies — ideal for deep-sky stargazing.'
      : illumination <= 65
        ? 'Moderate moonlight — bright planets and constellations visible.'
        : 'Bright moonlight — best for lunar observation and night landscapes.';

  return {
    name,
    emoji,
    illumination,
    ageDays: Number(ageDays.toFixed(1)),
    stargazingNote,
  };
}

function parseIsoMinutes(iso?: string): number | null {
  if (!iso) return null;
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(mins)) return null;
  return hours * 60 + mins;
}

function formatMinutesClock(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hour24 = Math.floor(normalized / 60);
  const min = normalized % 60;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(min).padStart(2, '0')} ${suffix}`;
}

export function getSolarPhotographyInfo(
  sunriseIso?: string,
  sunsetIso?: string,
): SolarPhotographyInfo {
  const riseMins = parseIsoMinutes(sunriseIso);
  const setMins = parseIsoMinutes(sunsetIso);

  if (riseMins === null || setMins === null) {
    return {
      daylightDuration: '--',
      morningGoldenHour: '--',
      eveningGoldenHour: '--',
      eveningBlueHour: '--',
    };
  }

  const diff = setMins >= riseMins ? setMins - riseMins : 1440 - riseMins + setMins;
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;

  return {
    daylightDuration: `${hrs}h ${mins}m`,
    morningGoldenHour: `${formatMinutesClock(riseMins)} – ${formatMinutesClock(riseMins + 60)}`,
    eveningGoldenHour: `${formatMinutesClock(setMins - 60)} – ${formatMinutesClock(setMins)}`,
    eveningBlueHour: `${formatMinutesClock(setMins)} – ${formatMinutesClock(setMins + 30)}`,
  };
}

function isRainyOrStormy(code: number, precipitation: number): boolean {
  return (
    precipitation >= 0.4 ||
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 99)
  );
}

function isSnowy(code: number): boolean {
  return code >= 71 && code <= 77;
}

export function buildLifestyleInsights(
  current: CurrentWeather,
  today: DailyForecastItem | undefined,
  airQuality: AirQualityData,
  date: Date = new Date(),
): LifestyleInsights {
  const feelsC = current.apparentTemperature;
  const rainRisk =
    isRainyOrStormy(current.weatherCode, current.precipitation) ||
    (today?.precipitationProbabilityMax ?? 0) >= 55;
  const snowRisk = isSnowy(current.weatherCode);
  const windy = current.windSpeed >= 26 || current.windGusts >= 40;
  const highUv = current.uvIndex >= 5 || (today?.uvIndexMax ?? 0) >= 6;

  // 1. Outfit Recommendation
  let headline = 'Light Layers';
  let icon = '🧥';
  let summary = 'Comfortable conditions — breathable shirt with a light layer.';

  if (feelsC >= 29) {
    headline = 'Ultra-Light & Breathable';
    icon = '👕';
    summary = 'Hot outdoors — wear linen or cotton and stay hydrated.';
  } else if (feelsC >= 22) {
    headline = 'T-Shirt & Casual';
    icon = '🕶️';
    summary = 'Warm and pleasant — short sleeves are ideal.';
  } else if (feelsC >= 14) {
    headline = 'Light Jacket or Sweater';
    icon = '🧥';
    summary = 'Mild air — a light cardigan or overshirt keeps you comfortable.';
  } else if (feelsC >= 5) {
    headline = 'Warm Coat & Layers';
    icon = '🧣';
    summary = 'Chilly temperatures — layer up with a warm coat.';
  } else {
    headline = 'Heavy Winter Gear';
    icon = '🧤';
    summary = 'Freezing air — insulated coat, gloves, and thermal layers.';
  }

  const tags: string[] = [];
  if (rainRisk) {
    tags.push('☔ Umbrella');
    tags.push('🧥 Waterproof');
  }
  if (snowRisk) {
    tags.push('🥾 Grip Boots');
  }
  if (highUv && current.isDay) {
    tags.push('🧴 SPF 30+');
    tags.push('🕶️ Sunglasses');
  }
  if (windy) {
    tags.push('🌬️ Windbreaker');
  }
  if (tags.length === 0) {
    tags.push('👟 Everyday Wear');
    tags.push('💧 Hydrate');
  }

  const outfitDetail = `Feels like ${Math.round(feelsC)}°C with ${Math.round(current.humidity)}% humidity and ${Math.round(current.windSpeed)} km/h wind.`;

  // 2. Outdoor & Running Index
  let outdoorStatus: LifestyleIndexItem['status'] = 'Great';
  let outdoorColor = '#34d399';
  let outdoorSummary = 'Ideal conditions for a run or walk.';
  let outdoorDetail = `Clean air (AQI ${Math.round(airQuality.usAqi)}) and comfortable temp.`;

  if (current.weatherCode >= 95 || airQuality.usAqi > 150) {
    outdoorStatus = 'Poor';
    outdoorColor = '#f87171';
    outdoorSummary = 'Move workouts indoors right now.';
    outdoorDetail =
      current.weatherCode >= 95
        ? 'Active storm risk outdoors.'
        : `Elevated US AQI (${Math.round(airQuality.usAqi)}).`;
  } else if (rainRisk || snowRisk || feelsC >= 33 || feelsC <= 0) {
    outdoorStatus = 'Caution';
    outdoorColor = '#fb923c';
    outdoorSummary = 'Plan shorter sessions with proper gear.';
    outdoorDetail = rainRisk
      ? 'Wet surfaces and precipitation expected.'
      : 'Extreme thermal load — pace yourself.';
  } else if (airQuality.usAqi > 80 || windy || current.uvIndex >= 8) {
    outdoorStatus = 'Fair';
    outdoorColor = '#fbbf24';
    outdoorSummary = 'Manageable outdoors with precautions.';
    outdoorDetail = windy
      ? 'Strong headwinds may slow outdoor runs.'
      : 'Peak UV or moderate air quality detected.';
  }

  // 3. Driving Conditions
  const visKm = current.visibilityMeters / 1000;
  let drivingStatus: LifestyleIndexItem['status'] = 'Great';
  let drivingColor = '#34d399';
  let drivingSummary = 'Clear roads and strong visibility.';
  let drivingDetail = `Visibility ${visKm.toFixed(1)} km with manageable winds.`;

  if (current.weatherCode >= 95 || visKm < 2 || snowRisk) {
    drivingStatus = 'Caution';
    drivingColor = '#f87171';
    drivingSummary = 'Reduced traction or low visibility.';
    drivingDetail = `Visibility ${visKm.toFixed(1)} km — allow extra braking distance.`;
  } else if (rainRisk || visKm < 6 || current.windGusts >= 45) {
    drivingStatus = 'Fair';
    drivingColor = '#fbbf24';
    drivingSummary = 'Wet pavement or crosswinds possible.';
    drivingDetail = `Watch for spray and gusts up to ${Math.round(current.windGusts)} km/h.`;
  }

  // 4. Stargazing Index
  const moon = getMoonPhaseInfo(date);
  let starStatus: LifestyleIndexItem['status'] = 'Great';
  let starColor = '#34d399';
  let starSummary = 'Clear skies for night viewing.';
  let starDetail = `${moon.name} (${moon.illumination}% lit) • ${Math.round(current.cloudCover)}% clouds.`;

  if (current.cloudCover >= 70 || rainRisk || snowRisk) {
    starStatus = 'Poor';
    starColor = '#f87171';
    starSummary = 'Heavy cloud cover obscures stars.';
    starDetail = `${Math.round(current.cloudCover)}% cloud cover currently overhead.`;
  } else if (current.cloudCover >= 35 || moon.illumination >= 80) {
    starStatus = 'Fair';
    starColor = '#fbbf24';
    starSummary = 'Partly clear — bright stars & moon visible.';
    starDetail = `${moon.name} (${moon.illumination}% lit) with ${Math.round(current.cloudCover)}% clouds.`;
  } else {
    starStatus = 'Good';
    starColor = '#38bdf8';
    starSummary = 'Crisp sky clarity after sunset.';
    starDetail = moon.stargazingNote;
  }

  return {
    outfit: {
      headline,
      summary,
      icon,
      tags: tags.slice(0, 4),
      detail: outfitDetail,
    },
    indices: [
      {
        id: 'outdoor',
        label: 'OUTDOOR RUN',
        icon: '🏃',
        status: outdoorStatus,
        color: outdoorColor,
        summary: outdoorSummary,
        detail: outdoorDetail,
      },
      {
        id: 'driving',
        label: 'DRIVING',
        icon: '🚗',
        status: drivingStatus,
        color: drivingColor,
        summary: drivingSummary,
        detail: drivingDetail,
      },
      {
        id: 'stargazing',
        label: 'STARGAZING',
        icon: '✨',
        status: starStatus,
        color: starColor,
        summary: starSummary,
        detail: starDetail,
      },
    ],
  };
}
