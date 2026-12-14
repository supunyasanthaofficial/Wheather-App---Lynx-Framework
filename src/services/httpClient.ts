import { SECURITY_LIMITS, assertSafeApiUrl } from '../config/security.js';

export class HttpStatusError extends Error {
  constructor(public readonly status: number) {
    super(`HTTP ${status}`);
    this.name = 'HttpStatusError';
  }
}

export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export interface FetchJsonOptions {
  signal?: AbortSignal;
  retries?: number;
}

export async function fetchJsonWithTimeout(
  url: string,
  options: FetchJsonOptions = {},
): Promise<unknown> {
  const safeUrl = assertSafeApiUrl(url).toString();
  const maxRetries = options.retries ?? 0;
  let attempt = 0;

  while (true) {
    if (options.signal?.aborted) {
      throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    }

    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    const onExternalAbort = () => controller?.abort();
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });

    const timer = controller
      ? setTimeout(() => controller.abort(), SECURITY_LIMITS.requestTimeoutMs)
      : null;

    try {
      const response = await fetch(safeUrl, {
        ...(controller ? { signal: controller.signal } : {}),
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new HttpStatusError(response.status);
      }
      return await response.json();
    } catch (err) {
      const isClientHttpError =
        err instanceof HttpStatusError && err.status >= 400 && err.status < 500;
      const shouldRetry =
        attempt < maxRetries &&
        !isClientHttpError &&
        !options.signal?.aborted &&
        !isAbortError(err);

      if (!shouldRetry) {
        throw err;
      }

      attempt += 1;
      await delay(
        SECURITY_LIMITS.retryBaseDelayMs * attempt,
        options.signal,
      );
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  }
}
