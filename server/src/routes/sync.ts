import { createHash, timingSafeEqual } from 'node:crypto';

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import type { CacheStore } from '../cache.js';
import type { WeatherProxyService } from '../weatherService.js';

const deviceIdSchema = z
  .string()
  .min(8)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/);

const deviceTokenSchema = z
  .string()
  .min(16)
  .max(128)
  .regex(/^[a-zA-Z0-9_.-]+$/);

const savedCitySchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  country: z.string().max(120).optional(),
  admin1: z.string().max(120).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().min(1).max(80),
  isCurrentLocation: z.boolean().optional(),
});

const alertThresholdsSchema = z.object({
  rainProbability: z.number().min(0).max(100),
  uvIndex: z.number().min(0).max(20),
  aqi: z.number().min(0).max(500),
});

const preferencesPayloadSchema = z.object({
  tempUnit: z.enum(['C', 'F']),
  windUnit: z.enum(['kmh', 'mph']),
  use24Hour: z.boolean(),
  activeCityId: z.string().min(1).max(80).optional(),
  themeMode: z.enum(['auto', 'day', 'night', 'high-contrast']).optional(),
  reducedMotion: z.boolean().optional(),
  alertThresholds: alertThresholdsSchema.optional(),
  savedCities: z.array(savedCitySchema).max(12).optional(),
});

const streamQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),
});

interface StoredPreferenceRecord {
  tokenHash: string;
  preferences: z.infer<typeof preferencesPayloadSchema>;
}

const PREF_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days
const HEARTBEAT_INTERVAL_MS = 30_000;
const WEATHER_PUSH_INTERVAL_MS = 60_000;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function tokensMatch(expectedHash: string, providedToken: string): boolean {
  const actualBuf = Buffer.from(hashToken(providedToken), 'utf8');
  const expectedBuf = Buffer.from(expectedHash, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

function extractDeviceToken(req: FastifyRequest): string | null {
  const header = req.headers['x-device-token'];
  const raw = Array.isArray(header) ? header[0] : header;
  if (!raw) return null;
  const parsed = deviceTokenSchema.safeParse(raw.trim());
  return parsed.success ? parsed.data : null;
}

function safeParseStoredRecord(raw: unknown): StoredPreferenceRecord | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredPreferenceRecord>;
    if (
      typeof parsed?.tokenHash === 'string' &&
      parsed.preferences &&
      typeof parsed.preferences === 'object'
    ) {
      return parsed as StoredPreferenceRecord;
    }
    return null;
  } catch {
    return null;
  }
}

function buildSseHeaders(reply: FastifyReply): Record<string, string | string[]> {
  const headers: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(reply.getHeaders())) {
    if (value !== undefined) {
      headers[key] = Array.isArray(value)
        ? value.map(String)
        : String(value);
    }
  }
  headers['Content-Type'] = 'text/event-stream';
  headers['Cache-Control'] = 'no-cache';
  headers.Connection = 'keep-alive';
  return headers;
}

export function registerSyncRoutes(
  app: FastifyInstance,
  cache: CacheStore,
  service?: WeatherProxyService,
): void {
  app.get('/api/v1/preferences/:deviceId', async (req, reply) => {
    const parsedId = deviceIdSchema.safeParse(
      (req.params as { deviceId?: string }).deviceId,
    );
    if (!parsedId.success) {
      return reply.status(400).send({ error: 'Invalid deviceId' });
    }

    const token = extractDeviceToken(req);
    if (!token) {
      return reply.status(401).send({ error: 'Missing or invalid x-device-token' });
    }

    const raw = await cache.get(`prefs:${parsedId.data}`);
    const record = safeParseStoredRecord(raw);
    if (!record) {
      return reply.status(404).send({ error: 'Preferences not found' });
    }

    if (!tokensMatch(record.tokenHash, token)) {
      return reply.status(403).send({ error: 'Forbidden' });
    }

    return reply.send(record.preferences);
  });

  app.put('/api/v1/preferences/:deviceId', async (req, reply) => {
    const parsedId = deviceIdSchema.safeParse(
      (req.params as { deviceId?: string }).deviceId,
    );
    if (!parsedId.success) {
      return reply.status(400).send({ error: 'Invalid deviceId' });
    }

    const token = extractDeviceToken(req);
    if (!token) {
      return reply.status(401).send({ error: 'Missing or invalid x-device-token' });
    }

    const parsedBody = preferencesPayloadSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return reply.status(400).send({ error: 'Invalid preferences payload' });
    }

    const existing = safeParseStoredRecord(
      await cache.get(`prefs:${parsedId.data}`),
    );
    if (existing && !tokensMatch(existing.tokenHash, token)) {
      return reply.status(403).send({ error: 'Forbidden' });
    }

    const record: StoredPreferenceRecord = {
      tokenHash: hashToken(token),
      preferences: parsedBody.data,
    };

    await cache.set(
      `prefs:${parsedId.data}`,
      JSON.stringify(record),
      PREF_TTL_SECONDS,
    );
    return reply.send({ status: 'saved' });
  });

  app.get('/api/v1/weather/stream', async (req, reply) => {
    const parsedQuery = streamQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return reply.status(400).send({ error: 'Invalid stream coordinates' });
    }

    const { lat, lon } = parsedQuery.data;
    const hasCoords = lat !== undefined && lon !== undefined;
    if ((lat !== undefined) !== (lon !== undefined)) {
      return reply
        .status(400)
        .send({ error: 'Both lat and lon must be provided together' });
    }

    reply.raw.writeHead(200, buildSseHeaders(reply));
    reply.raw.write(
      `event: connected\ndata: ${JSON.stringify({ ok: true, subscribed: hasCoords })}\n\n`,
    );

    const pushWeatherUpdate = async () => {
      if (!hasCoords || !service || reply.raw.writableEnded) return;
      try {
        const result = await service.getWeather(lat, lon);
        if (!reply.raw.writableEnded) {
          reply.raw.write(
            `event: weather\ndata: ${JSON.stringify(result)}\n\n`,
          );
        }
      } catch {
        if (!reply.raw.writableEnded) {
          reply.raw.write(
            `event: weather_error\ndata: ${JSON.stringify({ error: 'Upstream unavailable' })}\n\n`,
          );
        }
      }
    };

    if (hasCoords && service) {
      await pushWeatherUpdate();
    }

    const heartbeatTimer = setInterval(() => {
      if (!reply.raw.writableEnded) {
        reply.raw.write(
          `event: heartbeat\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`,
        );
      }
    }, HEARTBEAT_INTERVAL_MS);

    const weatherTimer =
      hasCoords && service
        ? setInterval(() => {
            void pushWeatherUpdate();
          }, WEATHER_PUSH_INTERVAL_MS)
        : null;

    req.raw.on('close', () => {
      clearInterval(heartbeatTimer);
      if (weatherTimer) clearInterval(weatherTimer);
    });
  });
}
