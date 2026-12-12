export function createOpenMeteoMockFetch(): typeof fetch {
  const hourlyTimes = Array.from({ length: 24 }, (_, i) => {
    const hour = String((10 + i) % 24).padStart(2, '0');
    return `2026-12-11T${hour}:00`;
  });

  const forecastPayload = {
    current: {
      time: '2026-12-11T10:00',
      temperature_2m: 18,
      relative_humidity_2m: 68,
      apparent_temperature: 17,
      is_day: 1,
      precipitation: 0,
      weather_code: 2,
      cloud_cover: 42,
      pressure_msl: 1017,
      wind_speed_10m: 21,
      wind_direction_10m: 235,
      wind_gusts_10m: 34,
    },
    hourly: {
      time: hourlyTimes,
      temperature_2m: hourlyTimes.map((_, i) => 16 + (i % 6)),
      apparent_temperature: hourlyTimes.map((_, i) => 15 + (i % 6)),
      precipitation_probability: hourlyTimes.map((_, i) => (i % 4) * 15),
      weather_code: hourlyTimes.map(() => 2),
      wind_speed_10m: hourlyTimes.map(() => 18),
      uv_index: hourlyTimes.map((_, i) => (i < 10 ? 5 : 0)),
      is_day: hourlyTimes.map((_, i) => (i < 10 ? 1 : 0)),
      visibility: hourlyTimes.map(() => 16000),
    },
    daily: {
      time: [
        '2026-12-11',
        '2026-12-12',
        '2026-12-13',
        '2026-12-14',
        '2026-12-15',
        '2026-12-16',
        '2026-12-17',
      ],
      weather_code: [2, 1, 61, 0, 2, 3, 95],
      temperature_2m_max: [21, 22, 19, 23, 20, 18, 17],
      temperature_2m_min: [13, 14, 12, 14, 13, 11, 10],
      sunrise: Array(7).fill('2026-12-11T06:42'),
      sunset: Array(7).fill('2026-12-11T17:54'),
      uv_index_max: [6, 6, 4, 7, 5, 4, 3],
      precipitation_sum: [0, 0, 5.4, 0, 0.2, 0.5, 8.2],
      precipitation_probability_max: [15, 10, 75, 5, 20, 30, 85],
      wind_speed_10m_max: [24, 20, 28, 18, 22, 25, 36],
    },
  };

  const aqiPayload = {
    current: {
      us_aqi: 32,
      pm2_5: 8.4,
      pm10: 16.2,
      ozone: 42,
      nitrogen_dioxide: 14,
    },
  };

  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('ipwho.is') || url.includes('bigdatacloud.net')) {
      throw new Error('Geolocation disabled in unit test');
    }
    const body = url.includes('air-quality') ? aqiPayload : forecastPayload;
    return {
      ok: true,
      status: 200,
      json: async () => body,
    } as Response;
  }) as typeof fetch;
}
