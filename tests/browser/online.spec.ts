import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { defaultSettings } from '../../src/services/schema';

import {
  forecast,
  openOnline,
  close,
  permissions,
  setupWeather,
  cacheRows,
} from './helpers/online';

test('opening Online and declining permission makes no provider requests', async ({ page }) => {
  await permissions(page, false);
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith('https://')) requests.push(request.url());
  });
  await page.goto('/');
  await openOnline(page);
  await page.getByRole('button', { name: 'Enable weather', exact: true }).click();
  await expect(page.getByText('Permission declined. This connection remains off.')).toBeVisible();
  expect(requests).toEqual([]);
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('still.connections.v1') || '{}').weather,
    ),
  ).not.toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('weather uses rounded city coordinates, caches across tabs and shows saved forecast offline', async ({
  page,
  context,
}) => {
  let calls = 0;
  let url = '';
  let offline = false;
  await context.route('https://api.open-meteo.com/**', (route) => {
    calls++;
    url = route.request().url();
    return offline ? route.abort() : route.fulfill({ json: forecast });
  });
  await page.goto('/');
  await setupWeather(page);
  const widget = page.getByRole('article', { name: 'Weather', exact: true });
  await expect(widget.locator('.weather-temperature')).toHaveText('21°C');
  expect(new URL(url).searchParams.get('latitude')).toBe('38.73');
  expect(new URL(url).searchParams.get('longitude')).toBe('-9.14');
  await page.reload();
  await expect(widget.locator('.weather-temperature')).toHaveText('21°C');
  expect(calls).toBe(1);
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.locator('.weather-temperature')).toHaveText('21°C');
  expect(calls).toBe(1);
  await other.close();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const request = indexedDB.open('still.network', 1);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('entries', 'readwrite');
          const store = tx.objectStore('entries');
          const all = store.getAll();
          all.onsuccess = () =>
            all.result.forEach((row) => store.put({ ...row, at: Date.now() - 31 * 60000 }));
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
  );
  offline = true;
  await page.reload();
  await expect(widget.getByText(/Offline or provider unavailable/)).toBeVisible();
  expect(calls).toBe(2);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await openOnline(page);
  await page.getByLabel('Temperature units').selectOption('fahrenheit');
  await close(page);
  await expect(widget.locator('.weather-temperature')).toHaveText('70°F');
});

test('revocation clears cached weather and stops it across open tabs', async ({
  page,
  context,
}) => {
  let calls = 0;
  await context.route('https://api.open-meteo.com/**', (route) => {
    calls++;
    return route.fulfill({ json: forecast });
  });
  await page.goto('/');
  await setupWeather(page);
  await expect(page.locator('.weather-temperature')).toBeVisible();
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.locator('.weather-temperature')).toBeVisible();
  await openOnline(page);
  await page.getByRole('button', { name: 'Disable weather', exact: true }).click();
  await expect(page.getByText('Weather disabled. Permission and cache removed.')).toBeVisible();
  await expect(other.getByRole('button', { name: 'Set up weather' })).toBeVisible();
  expect(await cacheRows(page)).toEqual([]);
  await other.reload();
  await expect(other.getByRole('button', { name: 'Set up weather' })).toBeVisible();
  expect(calls).toBe(1);
});

test('one-time geolocation requests only on click, rounds data and removes permission', async ({
  page,
}) => {
  await permissions(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (resolve: (v: unknown) => void) =>
          resolve({ coords: { latitude: 38.726478, longitude: -9.142851 } }),
      },
    }),
  );
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ json: forecast }));
  await page.goto('/');
  await openOnline(page);
  await page.getByRole('button', { name: 'Enable weather', exact: true }).click();
  expect(
    await page.evaluate(
      () => (window as unknown as { permissionRequests: unknown[] }).permissionRequests,
    ),
  ).toHaveLength(1);
  await page.getByRole('button', { name: 'Use approximate location once' }).click();
  await expect(page.getByText('Weather set to Approximate location.')).toBeVisible();
  const location = await page.evaluate(
    () => JSON.parse(localStorage.getItem('still.settings.v1')!).profiles[0].weather.location,
  );
  expect(location).toEqual({ name: 'Approximate location', latitude: 38.73, longitude: -9.14 });
  expect(
    await page.evaluate(() =>
      (
        window as unknown as {
          chrome: { permissions: { contains: (p: unknown) => Promise<boolean> } };
        }
      ).chrome.permissions.contains({ permissions: ['geolocation'] }),
    ),
  ).toBe(false);
});

test('suggestions debounce, skip email text, support keyboard selection and remain accessible', async ({
  page,
}) => {
  const queries: string[] = [];
  await page.route('https://en.wikipedia.org/**', (route) => {
    const query = new URL(route.request().url()).searchParams.get('search')!;
    queries.push(query);
    return route.fulfill({
      json: [
        query,
        ['Solar system', 'Solar energy'],
        ['', ''],
        [
          'https://en.wikipedia.org/wiki/Solar_system',
          'https://en.wikipedia.org/wiki/Solar_energy',
        ],
      ],
    });
  });
  await page.goto('/');
  await openOnline(page);
  await page.getByRole('button', { name: 'Enable wikipedia suggestions', exact: true }).click();
  await close(page);
  const input = page.getByRole('combobox', { name: 'Search the web', exact: true });
  await input.fill('secret@example.com');
  await page.waitForTimeout(550);
  expect(queries).toEqual([]);
  await input.fill('so');
  await input.fill('solar');
  await expect(page.getByRole('option', { name: 'Solar system', exact: true })).toBeVisible();
  expect(queries).toEqual(['solar']);
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', 'suggestion-0');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.route('https://duckduckgo.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Search destination</h1>' }),
  );
  await input.press('Enter');
  await expect(page).toHaveURL(/q=Solar%20system/);
});

test('outdated suggestion responses never replace the latest query', async ({ page }) => {
  let firstRequested = false;
  await page.route('https://en.wikipedia.org/**', async (route) => {
    const query = new URL(route.request().url()).searchParams.get('search')!;
    if (query === 'old') {
      firstRequested = true;
      await new Promise((resolve) => setTimeout(resolve, 900));
    }
    await route.fulfill({
      json: [query, [`${query} topic`], [''], ['https://en.wikipedia.org/wiki/Topic']],
    });
  });
  await page.goto('/');
  await openOnline(page);
  await page.getByRole('button', { name: 'Enable wikipedia suggestions', exact: true }).click();
  await close(page);
  const input = page.getByRole('combobox', { name: 'Search the web', exact: true });
  await input.fill('old');
  await expect.poll(() => firstRequested).toBe(true);
  await input.fill('new');
  await expect(page.getByRole('option', { name: 'new topic', exact: true })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByRole('option', { name: 'old topic', exact: true })).toHaveCount(0);
  await input.press('Escape');
  await expect(page.getByRole('listbox', { name: 'Wikipedia topics' })).toHaveCount(0);
});

test('restoring a backup disables live connections before imported settings can fetch', async ({
  page,
}) => {
  let calls = 0;
  await page.route('https://api.open-meteo.com/**', (route) => {
    calls++;
    return route.fulfill({ json: forecast });
  });
  await page.goto('/');
  await setupWeather(page);
  await expect(page.locator('.weather-temperature')).toBeVisible();
  const settings = defaultSettings();
  settings.profiles[0].widgets = [{ id: 'weather', size: 'normal' }];
  settings.profiles[0].weather.location = {
    name: 'Imported city',
    latitude: 51.51,
    longitude: -0.13,
  };
  await openOnline(page);
  await page
    .getByRole('navigation', { name: 'Customization sections' })
    .getByRole('button', { name: 'Your data', exact: true })
    .click();
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'network.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        format: 'still-backup',
        version: 1,
        exportedAt: '',
        settings,
        images: [],
        connections: { weather: true },
      }),
    ),
  });
  await page.getByRole('button', { name: 'Restore this backup' }).click();
  await expect(page.getByText('Backup restored successfully.')).toBeVisible();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('still.connections.v1')!).weather),
  ).toBe(false);
  expect(await cacheRows(page)).toEqual([]);
  await close(page);
  await expect(page.getByRole('button', { name: 'Set up weather' })).toBeVisible();
  expect(calls).toBe(1);
});

test('online wallpaper validates credits, uses a local blob, caches and revokes cleanly', async ({
  page,
}) => {
  let downloads = 0;
  let metadataCalls = 0;
  await page.goto('/');
  const png = Buffer.from(
    await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d')!;
      const gradient = ctx.createLinearGradient(0, 0, 1280, 720);
      gradient.addColorStop(0, '#31545c');
      gradient.addColorStop(1, '#aaa37a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1280, 720);
      return canvas.toDataURL().split(',')[1];
    }),
    'base64',
  );
  await page.route('https://commons.wikimedia.org/w/api.php**', (route) => {
    metadataCalls++;
    return route.fulfill({
      json: {
        query: {
          pages: [
            {
              title: 'File:Quiet landscape.jpg',
              imageinfo: [
                {
                  thumburl:
                    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Quiet.jpg/1920px-Quiet.jpg?utm_source=unnecessary',
                  descriptionurl: 'https://commons.wikimedia.org/wiki/File:Quiet_landscape.jpg',
                  width: 1920,
                  height: 1080,
                  extmetadata: {
                    Artist: { value: '<a href="https://evil.example/">Ada &amp; Ben</a>' },
                    LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' },
                  },
                },
              ],
            },
          ],
        },
      },
    });
  });
  await page.route('https://thumb.wikimedia.org/**', (route) => {
    downloads++;
    expect(route.request().url()).not.toContain('utm_');
    return route.fulfill({ contentType: 'image/png', body: png });
  });
  await openOnline(page);
  await page.getByRole('button', { name: 'Enable commons wallpapers', exact: true }).click();
  expect(metadataCalls).toBe(0);
  await page.getByLabel('Wallpaper rotation').selectOption('off');
  await page.getByRole('button', { name: 'Use online wallpaper', exact: true }).click();
  await close(page);
  await expect(page.locator('.background-photo')).toHaveAttribute('style', /blob:/);
  const credit = page.getByRole('complementary', { name: 'Wallpaper attribution' });
  await expect(credit).toContainText('Ada & Ben');
  await expect(credit.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute(
    'href',
    'https://creativecommons.org/licenses/by-sa/4.0/',
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: 'test-results/still-online-wallpaper.png' });
  await page.reload();
  await expect(page.locator('.background-photo')).toHaveAttribute('style', /blob:/);
  expect(downloads).toBe(1);
  expect(metadataCalls).toBe(1);
  // A corrupted cached credit cannot introduce a script or external tracking link.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const request = indexedDB.open('still.network', 1);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('entries', 'readwrite');
          const store = tx.objectStore('entries');
          const all = store.getAll();
          all.onsuccess = () =>
            all.result.forEach((row) =>
              store.put({
                ...row,
                data: {
                  ...row.data,
                  credit: { ...row.data.credit, source: 'javascript:alert(1)' },
                },
              }),
            );
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await expect(page.locator('.background-photo')).toHaveAttribute('style', /blob:/);
  expect(downloads).toBe(2);
  await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
  await page.route('https://commons.wikimedia.org/w/api.php**', (route) => route.abort());
  await openOnline(page);
  await page.getByRole('button', { name: 'Next landscape', exact: true }).click();
  await close(page);
  await expect(credit).toContainText('saved offline copy');
  await expect(page.locator('.background-photo')).toHaveAttribute('style', /blob:/);
  await openOnline(page);
  await page.getByRole('button', { name: 'Disable commons wallpapers', exact: true }).click();
  await expect(
    page.getByText('Commons wallpapers disabled. Permission and cache removed.'),
  ).toBeVisible();
  await expect(page.locator('.background-photo')).toHaveCount(0);
  expect(await cacheRows(page)).toEqual([]);
});

test('malformed forecast is recoverable and never cached', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({ json: { error: true } }),
  );
  await page.goto('/');
  await setupWeather(page);
  await expect(page.getByRole('button', { name: 'Try weather again' })).toBeVisible();
  expect(await cacheRows(page)).toEqual([]);
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ json: forecast }));
  await page.getByRole('button', { name: 'Try weather again' }).click();
  await expect(page.locator('.weather-temperature')).toHaveText('21°C');
});
