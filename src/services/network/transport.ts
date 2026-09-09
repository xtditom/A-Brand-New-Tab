import { assertConnected, trackRequest, type Connection } from './connections';
const routes: Record<Connection, Record<string, RegExp>> = {
  weather: {
    'api.open-meteo.com': /^\/v1\/forecast$/,
    'geocoding-api.open-meteo.com': /^\/v1\/search$/,
  },
  suggestions: { 'en.wikipedia.org': /^\/w\/api\.php$/ },
  wallpaper: {
    'commons.wikimedia.org': /^\/w\/api\.php$/,
    'upload.wikimedia.org': /^\/wikipedia\/commons\//,
    'thumb.wikimedia.org': /^\/wikipedia\/commons\//,
  },
};
export function allowedEndpoint(feature: Connection, input: string) {
  try {
    const url = new URL(input);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      (routes[feature][url.hostname]?.test(url.pathname) ?? false)
    );
  } catch {
    return false;
  }
}
const cooldown = new Map<string, number>();
export async function requestBlob(
  feature: Connection,
  url: string,
  signal: AbortSignal,
  maximum = 256 * 1024,
): Promise<Blob> {
  if (!allowedEndpoint(feature, url)) throw new Error('Blocked an unsupported provider address.');
  const host = new URL(url).hostname;
  if ((cooldown.get(host) || 0) > Date.now())
    throw new Error('Provider is busy. Please try again later.');
  const controller = new AbortController();
  const cleanup = trackRequest(feature, controller);
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 10000);
  try {
    await assertConnected(feature);
    signal.throwIfAborted();
    controller.signal.throwIfAborted();
    const response = await fetch(url, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      cache: 'no-store',
      headers:
        host.endsWith('wikipedia.org') || host === 'commons.wikimedia.org'
          ? { 'Api-User-Agent': 'Still/0.2 (https://github.com/xtditom/A-Brand-New-Tab)' }
          : {},
    });
    if (response.status === 429 || response.status === 503) {
      const retry = response.headers.get('Retry-After') || '60';
      const duration = /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now();
      cooldown.set(
        host,
        Date.now() +
          Math.max(60000, Math.min(Number.isFinite(duration) ? duration : 60000, 86400000)),
      );
    }
    if (!response.ok)
      throw new Error(`Provider unavailable (${response.status}). Try again later.`);
    if (Number(response.headers.get('content-length')) > maximum)
      throw new Error('Provider response is too large.');
    const reader = response.body?.getReader();
    if (!reader) throw new Error('Provider returned an empty response.');
    const parts: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maximum) throw new Error('Provider response is too large.');
        parts.push(new Uint8Array(value));
      }
    } finally {
      await reader.cancel();
    }
    await assertConnected(feature);
    signal.throwIfAborted();
    controller.signal.throwIfAborted();
    return new Blob(parts, { type: response.headers.get('content-type')?.split(';')[0] || '' });
  } catch (error) {
    if (controller.signal.aborted && !signal.aborted)
      throw new Error('Request stopped or timed out. Check your connection and try again.');
    throw error;
  } finally {
    controller.abort();
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
    cleanup();
  }
}
export async function requestJson(
  feature: Connection,
  url: string,
  signal: AbortSignal,
): Promise<unknown> {
  const blob = await requestBlob(feature, url, signal);
  if (!['application/json', 'text/json'].includes(blob.type))
    throw new Error('Provider returned an unexpected format.');
  return JSON.parse(await blob.text());
}
