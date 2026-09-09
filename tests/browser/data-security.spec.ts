import { test, expect, chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

test('local photos survive backup, reset and restore without remote requests', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await page.getByRole('button', { name: 'Your photo', exact: true }).click();
  const photo = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 900;
    const context = canvas.getContext('2d')!;
    const pixels = context.createImageData(canvas.width, canvas.height);
    let seed = 41;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      pixels.data[i] = seed & 255;
      pixels.data[i + 1] = (seed >>> 8) & 255;
      pixels.data[i + 2] = (seed >>> 16) & 255;
      pixels.data[i + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
    return canvas.toDataURL('image/webp', 1).split(',')[1];
  });
  const source = Buffer.from(photo, 'base64');
  expect(source.length).toBeGreaterThan(512 * 1024);
  expect(source.length).toBeLessThan(5 * 1024 * 1024);
  await page
    .getByLabel('Upload background image')
    .setInputFiles({ name: 'large-photo.webp', mimeType: 'image/webp', buffer: source });
  await expect(page.locator('.background-photo')).toBeAttached();
  await expect(page.getByText('Photo 1 · current', { exact: true })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Customization sections' })
    .getByRole('button', { name: 'Your data' })
    .click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup', exact: true }).click();
  const download = await downloadPromise;
  const file = await download.path();
  const raw = await readFile(file!, 'utf8');
  const backup = JSON.parse(raw);
  expect(backup.images).toHaveLength(1);
  expect(backup.images[0].data).toMatch(/^data:image\/webp;base64,/);
  expect(Buffer.from(backup.images[0].data.split(',')[1], 'base64').length).toBeLessThanOrEqual(
    512 * 1024,
  );
  const originalId = backup.images[0].id;
  await page.getByRole('button', { name: 'Reset everything' }).click();
  await page.getByRole('button', { name: 'Delete all data' }).click();
  await expect(page.getByText('Everything has been reset. A fresh start.')).toBeVisible();
  await expect(page.locator('.background-photo')).toHaveCount(0);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'roundtrip.json',
    mimeType: 'application/json',
    buffer: Buffer.from(raw),
  });
  await page.getByRole('button', { name: 'Restore this backup' }).click();
  await expect(page.getByText('Backup restored successfully.')).toBeVisible();
  await expect(page.locator('.background-photo')).toBeAttached();
  const restoredId = await page.evaluate(
    () => JSON.parse(localStorage.getItem('still.settings.v1')!).profiles[0].appearance.imageIds[0],
  );
  expect(restoredId).not.toBe(originalId);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.reload();
  await expect(page.locator('.background-photo')).toBeAttached();
});

test('quota failures show a visible error and preserve the saved snapshot', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  const original = await page.evaluate(() => localStorage.getItem('still.settings.v1'));
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage full', 'QuotaExceededError');
    };
  });
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('could not be saved');
  expect(await page.evaluate(() => localStorage.getItem('still.settings.v1'))).toBe(original);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('production CSP blocks connection attempts', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    try {
      await fetch('https://example.com/tracking');
      return 'allowed';
    } catch {
      return 'blocked';
    }
  });
  expect(result).toBe('blocked');
});

test('loads the real MV3 new-tab override in Chromium without permissions', async () => {
  const extensionPath = path.resolve('dist');
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
  });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('chrome://newtab');
    await expect(page.getByRole('button', { name: 'Customize', exact: true })).toBeVisible();
    const manifest = await page.evaluate(() =>
      (
        globalThis as unknown as {
          chrome: {
            runtime: {
              getManifest: () => {
                manifest_version: number;
                permissions?: string[];
                host_permissions?: string[];
              };
            };
          };
        }
      ).chrome.runtime.getManifest(),
    );
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions ?? []).toEqual([]);
    expect(manifest.host_permissions ?? []).toEqual([]);
    await page.getByRole('button', { name: 'Customize', exact: true }).click();
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
