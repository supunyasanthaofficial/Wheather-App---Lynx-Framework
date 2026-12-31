import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import type { CacheStore } from '../cache.js';

const deviceIdSchema = z
  .string()
  .min(8)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/);

const preferencesPayloadSchema = z.object({
  tempUnit: z.enum(['C', 'F']),
  windUnit: z.enum(['kmh', 'mph']),
  use24Hour: z.boolean(),
  themeMode: z.enum(['auto', 'day', 'night', 'high-contrast']).optional(),
  reducedMotion: z.boolean().optional(),
  savedCities: z.array(z.unknown()).max(12).optional(),
});

const PREF_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

export function registerSyncRoutes(
  app: FastifyInstance,
  cache: CacheStore,
): void {
  app.get('/api/v1/preferences/:deviceId', async (req, reply) => {
    const parsedId = deviceIdSchema.safeParse(
      (req.params as { deviceId?: string }).deviceId,
    );
    if (!parsedId.success) {
      return reply.status(400).send({ error: 'Invalid deviceId' });
    }

    const raw = await cache.get(`prefs:${parsedId.data}`);
    if (!raw || typeof raw !== 'string') {
      return reply.status(404).send({ error: 'Preferences not found' });
    }
    return reply.send(JSON.parse(raw));
  });

  app.put('/api/v1/preferences/:deviceId', async (req, reply) => {
    const parsedId = deviceIdSchema.safeParse(
      (req.params as { deviceId?: string }).deviceId,
    );
    if (!parsedId.success) {
      return reply.status(400).send({ error: 'Invalid deviceId' });
    }

    const parsedBody = preferencesPayloadSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return reply.status(400).send({ error: 'Invalid preferences payload' });
    }

    await cache.set(
      `prefs:${parsedId.data}`,
      JSON.stringify(parsedBody.data),
      PREF_TTL_SECONDS,
    );
    return reply.send({ status: 'saved' });
  });

  app.get('/api/v1/weather/stream', async (req, reply) => {
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    reply.raw.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

    const timer = setInterval(() => {
      reply.raw.write(
        `event: heartbeat\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`,
      );
    }, 30_000);

    req.raw.on('close', () => {
      clearInterval(timer);
    });
  });
}
