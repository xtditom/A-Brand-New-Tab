import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings, persistedSettingsSchema } from '../../src/services/schema';
import { parseBackup } from '../../src/services/backup';
import {
  parseWallpaper,
  plainMetadata,
  wallpaperSlot,
  changeWallpaperRotation,
} from '../../src/services/network/wallpaper';
import { suggestible } from '../../src/services/network/suggestions';
import { roundCoordinate, weatherSchema } from '../../src/services/network/weather';
import {
  CONNECTION_KEY,
  enableConnection,
  readConnections,
  assertConnected,
} from '../../src/services/network/connections';
import { allowedEndpoint, requestBlob, requestJson } from '../../src/services/network/transport';

beforeEach(() => {
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  });
  vi.stubGlobal('fetch', vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const signal = () => new AbortController().signal;
function consent() {
  localStorage.setItem(
    CONNECTION_KEY,
    JSON.stringify({ weather: true, suggestions: true, wallpaper: true }),
  );
}
const weatherURL = 'https://api.open-meteo.com/v1/forecast';
const reply = (data: unknown) =>
  new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });

describe('migration and consent boundary', () => {
  it('migrates v1 settings and backups without modifying the source', () => {
    const old = JSON.parse(JSON.stringify(defaultSettings()));
    old.version = 1;
    delete old.profiles[0].weather;
    delete old.profiles[0].appearance.wallpaper;
    old.profiles[0].notes = 'Keep me';
    const next = persistedSettingsSchema.parse(old);
    expect(next.version).toBe(3);
    expect(next.profiles[0].weather.location).toBeNull();
    expect(next.profiles[0].notes).toBe('Keep me');
    expect(old.version).toBe(1);
    expect(
      parseBackup(
        JSON.stringify({
          format: 'still-backup',
          version: 1,
          exportedAt: '',
          settings: old,
          images: [],
          connections: { weather: true },
        }),
      ).settings,
    ).toEqual(next);
    expect(persistedSettingsSchema.safeParse({ ...old, version: 99 }).success).toBe(false);
  });
  it('fails closed on missing and corrupt consent', async () => {
    expect(readConnections().weather).toBe(false);
    localStorage.setItem(CONNECTION_KEY, '{broken');
    await expect(requestJson('weather', weatherURL, signal())).rejects.toThrow('off');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('requests permission in the user gesture and never enables after denial', async () => {
    const request = vi.fn().mockResolvedValue(false);
    vi.stubGlobal('chrome', { permissions: { request } });
    const result = enableConnection('weather');
    expect(request).toHaveBeenCalledWith({
      origins: ['https://api.open-meteo.com/*', 'https://geocoding-api.open-meteo.com/*'],
    });
    await expect(result).rejects.toThrow('declined');
    expect(readConnections().weather).toBe(false);
  });
  it('does not restore consent if data was reset during a permission prompt', async () => {
    let resolve!: (value: boolean) => void;
    const remove = vi.fn().mockResolvedValue(true);
    vi.stubGlobal('chrome', {
      permissions: {
        request: () =>
          new Promise<boolean>((r) => {
            resolve = r;
          }),
        remove,
      },
    });
    const pending = enableConnection('weather');
    localStorage.setItem(CONNECTION_KEY, JSON.stringify({ weather: false, revision: 'reset' }));
    resolve(true);
    await expect(pending).rejects.toThrow('changed');
    expect(readConnections().weather).toBe(false);
    expect(remove).toHaveBeenCalled();
  });
  it('rechecks actual browser grants even when local consent exists', async () => {
    consent();
    vi.stubGlobal('chrome', { permissions: { contains: vi.fn().mockResolvedValue(false) } });
    await expect(assertConnected('weather')).rejects.toThrow('removed');
  });
});
describe('bounded private transport', () => {
  it.each([
    'http://api.open-meteo.com/v1/forecast',
    'https://api.open-meteo.com.evil.test/v1/forecast',
    'https://user:secret@api.open-meteo.com/v1/forecast',
    'https://api.open-meteo.com:8443/v1/forecast',
    'https://api.open-meteo.com/v1/other',
    'https://en.wikipedia.org/w/api.php',
  ])('rejects unsupported weather endpoint %s', (url) =>
    expect(allowedEndpoint('weather', url)).toBe(false),
  );
  it('omits credentials and referrer, rejects redirects, and validates JSON MIME', async () => {
    consent();
    vi.mocked(fetch).mockResolvedValue(reply({ current: 1 }));
    expect(await requestJson('weather', weatherURL, signal())).toEqual({ current: 1 });
    expect(fetch).toHaveBeenCalledWith(
      weatherURL,
      expect.objectContaining({
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        cache: 'no-store',
      }),
    );
    vi.mocked(fetch).mockResolvedValue(
      new Response('<html/>', { headers: { 'Content-Type': 'text/html' } }),
    );
    await expect(requestJson('weather', weatherURL, signal())).rejects.toThrow('format');
  });
  it('bounds streamed bytes even without a Content-Length header', async () => {
    consent();
    vi.mocked(fetch).mockResolvedValue(new Response('too long'));
    await expect(requestBlob('weather', weatherURL, signal(), 3)).rejects.toThrow('too large');
  });
  it('discards a response after consent was revoked during fetch', async () => {
    consent();
    vi.mocked(fetch).mockImplementation(async () => {
      localStorage.setItem(CONNECTION_KEY, '{}');
      return reply({});
    });
    await expect(requestJson('weather', weatherURL, signal())).rejects.toThrow('off');
  });
  it('enforces timeout and supports caller cancellation', async () => {
    consent();
    vi.useFakeTimers();
    vi.mocked(fetch).mockImplementation(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    );
    const pending = requestJson('weather', weatherURL, signal());
    const check = expect(pending).rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(10001);
    await check;
    const controller = new AbortController();
    controller.abort();
    await expect(requestJson('weather', weatherURL, controller.signal)).rejects.toThrow();
  });
  it('honors provider rate limits without automatic retry loops', async () => {
    consent();
    vi.mocked(fetch).mockResolvedValue(
      new Response('', { status: 429, headers: { 'Retry-After': '120' } }),
    );
    const url = 'https://en.wikipedia.org/w/api.php';
    await expect(requestJson('suggestions', url, signal())).rejects.toThrow('429');
    await expect(requestJson('suggestions', url, signal())).rejects.toThrow('busy');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
describe('provider validation', () => {
  it.each([
    'secret@example.com',
    'https://example.com',
    'token=secret',
    '123456789',
    'a',
    'x'.repeat(101),
  ])('does not suggest sensitive-shaped input %s', (query) =>
    expect(suggestible(query)).toBe(false),
  );
  it('supports ordinary topic text and rounds coordinates', () => {
    expect(suggestible('solar system')).toBe(true);
    expect(roundCoordinate(38.726478)).toBe(38.73);
    expect(roundCoordinate(-9.142851)).toBe(-9.14);
  });
  it('rejects incomplete or out-of-range forecast responses', () => {
    expect(weatherSchema.safeParse({ current: { temperature_2m: 900 } }).success).toBe(false);
  });
  const wallpaper = () => ({
    query: {
      pages: [
        {
          title: 'File:Landscape.jpg',
          imageinfo: [
            {
              thumburl:
                'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Landscape.jpg/1920px-Landscape.jpg?utm_source=tracking',
              descriptionurl: 'https://commons.wikimedia.org/wiki/File:Landscape.jpg',
              width: 1920,
              height: 1080,
              extmetadata: {
                Artist: { value: '<a href="//example.com">Ada &amp; Ben</a>' },
                LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' },
                Restrictions: { value: '' },
              },
            },
          ],
        },
      ],
    },
  });
  it('preserves plain attribution and license while stripping image tracking parameters', () => {
    const result = parseWallpaper(wallpaper());
    expect(result.credit.artist).toBe('Ada & Ben');
    expect(result.credit.license).toBe('CC BY-SA 4.0');
    expect(result.url).not.toContain('?');
    expect(plainMetadata('<img src="https://evil" onerror="alert(1)">A &#169;')).toBe('A ©');
  });
  it('rejects unknown licenses, missing attribution, restricted images, and hostile hosts', () => {
    const a = wallpaper();
    a.query.pages[0].imageinfo[0].extmetadata.LicenseUrl.value = 'https://example.com/license';
    expect(() => parseWallpaper(a)).toThrow();
    const b = wallpaper();
    b.query.pages[0].imageinfo[0].extmetadata.Artist.value = '';
    expect(() => parseWallpaper(b)).toThrow('attribution');
    const c = wallpaper();
    c.query.pages[0].imageinfo[0].extmetadata.Restrictions.value = 'trademark';
    expect(() => parseWallpaper(c)).toThrow('restrictions');
    const d = wallpaper();
    d.query.pages[0].imageinfo[0].thumburl =
      'https://thumb.wikimedia.org.evil.test/wikipedia/commons/x.jpg';
    expect(() => parseWallpaper(d)).toThrow();
  });
});

it('changing rotation keeps the currently displayed landscape', () => {
  const now = 1234567890123;
  const original = { rotation: 'daily' as const, index: 2 };
  for (const rotation of ['off', 'daily', 'hourly'] as const)
    expect(wallpaperSlot(changeWallpaperRotation(original, rotation, now), now)).toBe(
      wallpaperSlot(original, now),
    );
});
