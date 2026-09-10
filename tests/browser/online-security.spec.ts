import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { defaultSettings } from '../../src/services/schema';
import {
  forecast,
  openOnline,
  close,
  setupWeather,
  permissions,
  cacheRows,
} from './helpers/online';

test('an in-flight forecast is canceled by cross-tab revocation and never cached', async ({
  page,
  context,
}) => {
  let started = false;
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await context.route('https://api.open-meteo.com/**', async (route) => {
    started = true;
    await pending;
    await route.fulfill({ json: forecast });
  });
  await page.goto('/');
  await setupWeather(page);
  await expect.poll(() => started).toBe(true);
  const other = await context.newPage();
  await other.goto('/');
  await openOnline(other);
  await other.getByRole('button', { name: 'Disable weather', exact: true }).click();
  await expect(other.getByText('Weather disabled. Permission and cache removed.')).toBeVisible();
  release();
  await page.bringToFront();
  await expect(page.getByRole('button', { name: 'Set up weather' })).toBeVisible();
  await page.waitForTimeout(300);
  expect(await cacheRows(page)).toEqual([]);
  await expect(page.locator('.weather-temperature')).toHaveCount(0);
});

test('browser-side permission removal reconciles local consent and cache', async ({ page }) => {
  await permissions(page);
  await page.route('https://api.open-meteo.com/**', (route) => route.fulfill({ json: forecast }));
  await page.goto('/');
  await setupWeather(page);
  await expect(page.locator('.weather-temperature')).toBeVisible();
  await page.evaluate(() =>
    (
      window as unknown as { chrome: { permissions: { remove: (p: unknown) => Promise<boolean> } } }
    ).chrome.permissions.remove({ origins: ['https://api.open-meteo.com/*'] }),
  );
  await expect(page.getByRole('button', { name: 'Set up weather' })).toBeVisible();
  await expect.poll(() => cacheRows(page)).toEqual([]);
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('still.connections.v1')!).weather),
  ).toBe(false);
});

test('version-1 storage migrates without rewriting until a user edit and never enables online access', async ({
  page,
}) => {
  const old = JSON.parse(JSON.stringify(defaultSettings()));
  old.version = 1;
  old.profiles[0].greeting.name = 'Alex';
  delete old.profiles[0].weather;
  delete old.profiles[0].appearance.wallpaper;
  const raw = JSON.stringify(old);
  await page.addInitScript((raw) => localStorage.setItem('still.settings.v1', raw), raw);
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith('https://')) requests.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Alex/ })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('still.settings.v1'))).toBe(raw);
  await page.getByRole('combobox', { name: 'Search engine' }).selectOption('brave');
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('still.settings.v1')!).version),
  ).toBe(3);
  expect(requests).toEqual([]);
});

test('location denial is recoverable and releases one-time browser access', async ({ page }) => {
  await permissions(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (_resolve: unknown, reject: (e: unknown) => void) =>
          reject({ code: 1, message: 'Denied' }),
      },
    }),
  );
  await page.goto('/');
  await openOnline(page);
  await page.getByRole('button', { name: 'Enable weather', exact: true }).click();
  await page.getByRole('button', { name: 'Use approximate location once' }).click();
  await expect(
    page.getByText('Could not use your location. Check permission or enter a city.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Find city', exact: true })).toBeEnabled();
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

test('enabled Online settings fit small screens and pass accessibility in both themes', async ({
  page,
}) => {
  await page.goto('/');
  await page.setViewportSize({ width: 360, height: 800 });
  await openOnline(page);
  for (const name of [
    'Enable weather',
    'Enable wikipedia suggestions',
    'Enable commons wallpapers',
  ])
    await page.getByRole('button', { name, exact: true }).click();
  const nav = page.getByRole('navigation', { name: 'Customization sections' });
  for (const theme of ['Light', 'Dark']) {
    await nav.getByRole('button', { name: 'Appearance', exact: true }).click();
    await page.getByRole('button', { name: theme, exact: true }).click();
    await nav.getByRole('button', { name: 'Online', exact: true }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await close(page);
});
