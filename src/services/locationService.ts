import {
  getBffBaseUrl,
  isValidCoordinates,
  roundCoordinate,
} from '../config/security.js';
import type { CityLocation } from '../types/weather.js';
import {
  validateIpWhoIsResponse,
  validateReverseGeocodeResponse,
} from '../utils/apiValidation.js';
import { fetchJsonWithTimeout } from './httpClient.js';

function getBrowserPosition(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.geolocation ||
      typeof navigator.geolocation.getCurrentPosition !== 'function'
    ) {
      reject(new Error('Geolocation unavailable'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      (err) => reject(err),
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 300000 },
    );
  });
}

export async function detectCurrentLocation(): Promise<CityLocation | null> {
  try {
    const rawCoords = await getBrowserPosition();
    if (!isValidCoordinates(rawCoords.latitude, rawCoords.longitude)) {
      throw new Error('Invalid GPS coordinates');
    }

    // Round coordinates (~1.1 km) to protect exact user location privacy
    const latitude = roundCoordinate(rawCoords.latitude);
    const longitude = roundCoordinate(rawCoords.longitude);

    let name = 'Current Location';
    let country = 'Local GPS';
    let admin1: string | undefined;

    try {
      const bffBase = getBffBaseUrl();
      const reverseUrl = bffBase
        ? `${bffBase}/api/v1/reverse-geocode?lat=${latitude}&lon=${longitude}`
        : `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
      const rawGeo = await fetchJsonWithTimeout(reverseUrl);
      const geo = validateReverseGeocodeResponse(rawGeo);
      name = geo.city || geo.locality || name;
      country = geo.countryName || country;
      admin1 = geo.principalSubdivision;
    } catch {
      // Keep coordinate-based fallback label
    }

    return {
      id: `gps-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
      name,
      country,
      admin1,
      latitude,
      longitude,
    };
  } catch {
    try {
      const rawIp = await fetchJsonWithTimeout('https://ipwho.is/');
      const ipData = validateIpWhoIsResponse(rawIp);
      if (ipData) {
        const latitude = roundCoordinate(ipData.latitude);
        const longitude = roundCoordinate(ipData.longitude);
        return {
          id: `ip-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
          name: ipData.city || 'My Location',
          country: ipData.country || 'Detected',
          admin1: ipData.region,
          latitude,
          longitude,
          timezone: ipData.timezone,
        };
      }
    } catch {
      // Network unavailable
    }
    return null;
  }
}
