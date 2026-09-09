import type { Page } from '@playwright/test';
export const forecast = {
  current: {
    temperature_2m: 21,
    apparent_temperature: 20,
    relative_humidity_2m: 65,
    weather_code: 2,
    wind_speed_10m: 12,
  },
  daily: { temperature_2m_max: [24], temperature_2m_min: [16] },
};
export async function openOnline(page: Page) {
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Customization sections' })
    .getByRole('button', { name: 'Online', exact: true })
    .click();
}
export async function close(page: Page) {
  await page.getByRole('button', { name: 'Close dialog' }).click();
}
export async function permissions(page: Page, granted = true) {
  await page.addInitScript(
    ({ granted }) => {
      const grants = new Set<string>();
      const removed: ((p: { origins?: string[] }) => void)[] = [];
      const history: unknown[] = [];
      const api = {
        request: async (p: { origins?: string[]; permissions?: string[] }) => {
          history.push(p);
          if (granted)
            for (const name of [...(p.origins || []), ...(p.permissions || [])]) grants.add(name);
          return granted;
        },
        contains: async (p: { origins?: string[]; permissions?: string[] }) =>
          [...(p.origins || []), ...(p.permissions || [])].every((name) => grants.has(name)),
        remove: async (p: { origins?: string[]; permissions?: string[] }) => {
          for (const name of [...(p.origins || []), ...(p.permissions || [])]) grants.delete(name);
          removed.forEach((listener) => listener(p));
          return true;
        },
        onRemoved: {
          addListener: (listener: (p: { origins?: string[] }) => void) => removed.push(listener),
        },
      };
      Object.defineProperty(window, 'chrome', { value: { permissions: api }, configurable: true });
      Object.assign(window, { permissionRequests: history });
    },
    { granted },
  );
}
export async function setupWeather(page: Page) {
  await page.route('https://geocoding-api.open-meteo.com/**', (route) =>
    route.fulfill({
      json: {
        results: [
          { name: 'Lisbon', country: 'Portugal', latitude: 38.726478, longitude: -9.142851 },
        ],
      },
    }),
  );
  await openOnline(page);
  await page.getByRole('button', { name: 'Enable weather', exact: true }).click();
  await page.getByLabel('City', { exact: true }).fill('Lisbon');
  await page.getByRole('button', { name: 'Find city', exact: true }).click();
  await page.getByRole('button', { name: 'Lisbon, Portugal', exact: true }).click();
  await close(page);
}
export async function cacheRows(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ id: string; feature: string; at: number }[]>((resolve, reject) => {
        const request = indexedDB.open('still.network', 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore('entries', { keyPath: 'id' });
        request.onerror = reject;
        request.onsuccess = () => {
          const db = request.result;
          const read = db.transaction('entries').objectStore('entries').getAll();
          read.onsuccess = () => {
            resolve(read.result.map(({ id, feature, at }) => ({ id, feature, at })));
            db.close();
          };
        };
      }),
  );
}
