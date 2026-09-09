import { test, expect } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { defaultSettings } from '../../src/services/schema';

test('capture accurate store screenshots and a local performance sample', async ({ page }) => {
  await mkdir('release/store-assets', { recursive: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/');
  await expect(page.getByRole('searchbox')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => performance.getEntriesByName('first-contentful-paint').length))
    .toBeGreaterThan(0);
  const performanceSample = await page.evaluate(() => ({
    paint: performance
      .getEntriesByType('paint')
      .map((entry) => ({ name: entry.name, milliseconds: entry.startTime })),
    scripts: performance
      .getEntriesByType('resource')
      .filter((entry) => entry.name.endsWith('.js'))
      .map((entry) => entry.name.split('/').pop()),
    viewport: { width: innerWidth, height: innerHeight },
  }));
  await writeFile(
    'release/store-assets/performance-sample.json',
    JSON.stringify(
      {
        note: 'One local Chromium test sample; not a cross-device performance guarantee.',
        ...performanceSample,
        externalRequests: requests.filter((url) => !url.startsWith('http://127.0.0.1:4173')),
      },
      null,
      2,
    ),
  );

  // Freeze the displayed time only after measuring real browser performance.
  await page.clock.setFixedTime(new Date('2026-09-09T09:41:00Z'));
  await page.reload();
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await page.screenshot({ path: 'release/store-assets/01-minimal.png' });

  const sample = defaultSettings();
  sample.profiles[0].greeting.name = 'Alex';
  sample.profiles[0].widgets = [
    { id: 'focus', size: 'normal' },
    { id: 'tasks', size: 'normal' },
    { id: 'notes', size: 'normal' },
  ];
  sample.profiles[0].focus = { text: 'Make something meaningful.', done: false };
  sample.profiles[0].tasks = [
    { id: 'sample-1', text: 'A slow coffee, a clear mind', done: true },
    { id: 'sample-2', text: 'Finish the first chapter', done: false },
    { id: 'sample-3', text: 'Get outside for a little while', done: false },
  ];
  sample.profiles[0].notes =
    'A thought for later…\n\nLeave a little space between what you have to do and what you love to do.';
  await page.evaluate(
    (settings) => localStorage.setItem('still.settings.v1', JSON.stringify(settings)),
    sample,
  );
  await page.reload();
  await expect(page.getByRole('article', { name: 'Tasks', exact: true })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'release/store-assets/02-your-workspace.png' });
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your kind of calm.' })).toBeVisible();
  await page.screenshot({ path: 'release/store-assets/03-customize.png' });
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'release/store-assets/04-light.png' });

  // A small branded tile rendered from local HTML/CSS, with no simulated features.
  const icon = (await readFile('public/icons/icon-128.png')).toString('base64');
  await page.setViewportSize({ width: 440, height: 280 });
  await page.setContent(`<!doctype html><html lang="en"><head><title>Still</title><style>
    *{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at bottom right,#34412a,#171d19 75%);color:#efefe5;font-family:Arial,sans-serif;padding:28px 32px;height:280px}
    header{display:flex;align-items:center;gap:7px;font-size:25px;font-weight:600;letter-spacing:-1.5px}img{width:29px;height:29px}
    h1{font-size:37px;line-height:1.15;font-weight:400;letter-spacing:-1.5px;margin:25px 0 17px}p{font-size:11px;letter-spacing:.3px;color:#b8c2b1;margin:0}
    footer{display:flex;align-items:center;justify-content:space-between;margin-top:22px;font-size:9px;letter-spacing:1.5px;color:#b8c2b1}i{width:5px;height:5px;border-radius:50%;background:#c5d7b5;display:inline-block;margin-right:6px}
    </style></head><body><header><img src="data:image/png;base64,${icon}" alt=""/>still.</header><h1>Your space,<br>at your pace.</h1><p>A quieter, more personal new tab.</p><footer><span><i></i>LOCAL BY DESIGN</span><span>MAKE ROOM FOR YOU</span></footer></body></html>`);
  await page.screenshot({ path: 'release/store-assets/promo-440x280.png' });
});
