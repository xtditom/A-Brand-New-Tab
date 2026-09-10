import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile, mkdir } from 'node:fs/promises';
import { defaultProfile, defaultSettings, type Settings } from '../../src/services/schema';

async function seed(page: Page, settings: Settings, date = '2026-09-10T12:00:00Z') {
  await page.clock.setFixedTime(new Date(date));
  await page.goto('/');
  await page.evaluate(
    (settings) => localStorage.setItem('still.settings.v1', JSON.stringify(settings)),
    settings,
  );
  await page.reload();
}
async function section(page: Page, name: string) {
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Customization sections' })
    .getByRole('button', { name, exact: true })
    .click();
}
const base = () => {
  const settings = defaultSettings();
  settings.profiles[0].widgets = [
    { id: 'habits', size: 'normal' },
    { id: 'calendar', size: 'normal' },
  ];
  return settings;
};
const savedHabit = () => ({
  id: 'reading',
  name: 'Read a few pages',
  start: '2026-09-01',
  days: [1, 2, 3, 4, 5],
  completed: ['2026-09-08', '2026-09-09'],
});

test('habits are opt-in, created locally, check-ins persist and deletion needs confirmation', async ({
  page,
}) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (request.url().startsWith('https://')) external.push(request.url());
  });
  await page.clock.setFixedTime(new Date('2026-09-10T12:00:00Z'));
  await page.goto('/');
  await expect(page.getByRole('article', { name: 'Habits', exact: true })).toHaveCount(0);
  await section(page, 'Widgets');
  await page.getByRole('switch', { name: /Habits/ }).check();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  const widget = page.getByRole('article', { name: 'Habits', exact: true });
  await widget.getByRole('button', { name: 'Add habit', exact: true }).click();
  await page.getByLabel('Habit name', { exact: true }).fill('Read a few pages');
  await page.getByRole('checkbox', { name: 'Saturday', exact: true }).uncheck();
  await page.getByRole('checkbox', { name: 'Sunday', exact: true }).uncheck();
  await widget.getByRole('button', { name: 'Create habit', exact: true }).click();
  await expect(widget.getByRole('button', { name: 'Add habit', exact: true })).toBeFocused();
  const today = widget.getByRole('button', {
    name: /Read a few pages, Thursday, September 10, 2026/,
  });
  await today.click();
  await expect(today).toHaveAttribute('aria-pressed', 'true');
  await expect(
    widget.getByText('1 of 1 scheduled days · 1 day streak', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(today).toHaveAttribute('aria-pressed', 'true');
  await today.click();
  await expect(today).toHaveAttribute('aria-pressed', 'false');
  await widget.getByRole('button', { name: 'Delete habit: Read a few pages', exact: true }).click();
  await widget.getByRole('button', { name: 'Keep habit', exact: true }).click();
  await expect(today).toBeVisible();
  await widget.getByRole('button', { name: 'Delete habit: Read a few pages', exact: true }).click();
  await widget.getByRole('button', { name: 'Delete habit and history', exact: true }).click();
  await expect(today).toHaveCount(0);
  expect(external).toEqual([]);
});

test('scheduled habit history supports corrections, profile isolation and cross-tab updates', async ({
  page,
  context,
}) => {
  const settings = base();
  settings.profiles[0].habits = [savedHabit()];
  const work = defaultProfile('Work', 'work');
  work.widgets = [{ id: 'habits', size: 'normal' }];
  settings.profiles.push(work);
  await seed(page, settings);
  const widget = page.getByRole('article', { name: 'Habits', exact: true });
  await expect(
    widget.getByText('2 of 5 scheduled days · 2 day streak', { exact: true }),
  ).toBeVisible();
  const yesterday = widget.getByRole('button', {
    name: /Read a few pages, Wednesday, September 9, 2026/,
  });
  await yesterday.click();
  await expect(
    widget.getByText('1 of 5 scheduled days · 0 day streak', { exact: true }),
  ).toBeVisible();
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date('2026-09-10T12:00:00Z'));
  await other.goto('/');
  await yesterday.click();
  await expect(
    other.getByRole('button', { name: /Read a few pages, Wednesday, September 9, 2026/ }),
  ).toHaveAttribute('aria-pressed', 'true');
  await widget.getByRole('button', { name: 'Edit habit: Read a few pages', exact: true }).click();
  await page.getByLabel('Habit name').fill('Unsaved personal draft');
  await page.getByRole('combobox', { name: 'Active profile', exact: true }).selectOption('work');
  await expect(page.getByLabel('Habit name')).toHaveCount(0);
  await expect(widget.getByRole('region', { name: 'Read a few pages', exact: true })).toHaveCount(
    0,
  );
  await page
    .getByRole('combobox', { name: 'Active profile', exact: true })
    .selectOption('personal');
  await expect(yesterday).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Unsaved personal draft')).toHaveCount(0);
});

test('recurring events honor end dates, skip/restore one occurrence and delete the whole series', async ({
  page,
}) => {
  await seed(page, base());
  const calendar = page.getByRole('article', { name: 'Calendar', exact: true });
  await calendar.getByLabel('New calendar event').fill('Weekly planning');
  await calendar.getByRole('combobox', { name: 'Repeat', exact: true }).selectOption('weekly');
  await calendar.getByLabel('Repeat until (optional)').fill('2026-09-24');
  await calendar.getByRole('button', { name: 'Add event', exact: true }).click();
  const day = calendar.locator('[data-date="2026-09-10"]');
  await day.focus();
  await day.press('ArrowDown');
  await expect(calendar.locator('[data-date="2026-09-17"]')).toBeFocused();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Weekly planning', exact: true }),
  ).toBeVisible();
  await calendar
    .getByRole('button', { name: 'Delete event: Weekly planning', exact: true })
    .click();
  await calendar.getByRole('button', { name: 'Skip this date', exact: true }).click();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Weekly planning', exact: true }),
  ).toHaveCount(0);
  await calendar.getByText('Skipped on this date (1)', { exact: true }).click();
  await calendar
    .getByRole('button', { name: 'Restore event: Weekly planning', exact: true })
    .click();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Weekly planning', exact: true }),
  ).toBeVisible();
  await calendar.locator('[data-date="2026-09-24"]').click();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Weekly planning', exact: true }),
  ).toBeVisible();
  await calendar.locator('[data-date="2026-09-24"]').press('ArrowDown');
  await expect(calendar.locator('[data-date="2026-10-01"]')).toBeFocused();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Weekly planning', exact: true }),
  ).toHaveCount(0);
  await calendar.getByRole('button', { name: 'Today', exact: true }).click();
  await calendar
    .getByRole('button', { name: 'Delete event: Weekly planning', exact: true })
    .click();
  await calendar.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Weekly planning', exact: true }),
  ).toBeVisible();
  await calendar
    .getByRole('button', { name: 'Delete event: Weekly planning', exact: true })
    .click();
  await calendar.getByRole('button', { name: 'Delete entire series', exact: true }).click();
  await page.reload();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Weekly planning', exact: true }),
  ).toHaveCount(0);
});

test('calendar keyboard movement clamps month ends and monthly recurrence skips missing days', async ({
  page,
}) => {
  const settings = base();
  await seed(page, settings, '2026-01-31T12:00:00Z');
  const calendar = page.getByRole('article', { name: 'Calendar', exact: true });
  await calendar.getByLabel('New calendar event').fill('Month-end review');
  await calendar.getByRole('combobox', { name: 'Repeat', exact: true }).selectOption('monthly');
  await calendar.getByRole('button', { name: 'Add event', exact: true }).click();
  await calendar.locator('[data-date="2026-01-31"]').focus();
  await page.keyboard.press('PageDown');
  await expect(calendar.locator('[data-date="2026-02-28"]')).toBeFocused();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Month-end review', exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press('PageDown');
  await expect(calendar.locator('[data-date="2026-03-28"]')).toBeFocused();
  await calendar.locator('[data-date="2026-03-31"]').click();
  await expect(
    calendar.getByRole('button', { name: 'Delete event: Month-end review', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Home');
  await expect(calendar.locator('[data-date="2026-03-30"]')).toBeFocused();
  await page.keyboard.press('End');
  await expect(calendar.locator('[data-date="2026-04-05"]')).toBeFocused();
  expect(await calendar.locator('.calendar-grid button[tabindex="0"]').count()).toBe(1);
  await page.keyboard.press('Shift+PageUp');
  await expect(calendar.locator('[data-date="2025-04-05"]')).toBeFocused();
});

test('habits and recurring events survive backup restore with offline consent preserved', async ({
  page,
}) => {
  const settings = base();
  settings.profiles[0].habits = [savedHabit()];
  settings.profiles[0].events = [
    {
      id: 'series',
      text: 'Weekly planning',
      date: '2026-09-03',
      repeat: 'weekly',
      until: null,
      skipped: ['2026-09-10'],
    },
  ];
  await seed(page, settings);
  await section(page, 'Your data');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup', exact: true }).click();
  const download = await downloadPromise;
  const raw = await readFile((await download.path())!, 'utf8');
  const backup = JSON.parse(raw);
  expect(backup.settings.profiles[0].habits).toEqual(settings.profiles[0].habits);
  expect(backup.settings.profiles[0].events).toEqual(settings.profiles[0].events);
  expect(backup).not.toHaveProperty('connections');
  await page.getByRole('button', { name: 'Reset everything', exact: true }).click();
  await page.getByRole('button', { name: 'Delete all data', exact: true }).click();
  await expect(page.getByText('Everything has been reset. A fresh start.')).toBeVisible();
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'routines.json',
    mimeType: 'application/json',
    buffer: Buffer.from(raw),
  });
  await page.getByRole('button', { name: 'Restore this backup', exact: true }).click();
  await expect(page.getByText('Backup restored successfully.')).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(
    page.getByText('2 of 5 scheduled days · 2 day streak', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Skipped on this date (1)', { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('still.connections.v1')!).weather),
  ).toBe(false);
});

test('routine editors and check-ins are accessible in both themes on a narrow screen', async ({
  page,
}) => {
  const settings = base();
  settings.profiles[0].habits = [savedHabit()];
  await seed(page, settings);
  await page.setViewportSize({ width: 360, height: 800 });
  const widget = page.getByRole('article', { name: 'Habits', exact: true });
  for (const theme of ['Light', 'Dark']) {
    await section(page, 'Appearance');
    await page.getByRole('button', { name: theme, exact: true }).click();
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await widget.getByRole('button', { name: 'Edit habit: Read a few pages', exact: true }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await widget.getByRole('button', { name: 'Cancel', exact: true }).click();
  }
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: 'test-results/still-routines-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  // Show a user-configurable routines-only layout, with all controls in frame.
  const focused = base();
  focused.profiles[0].clock = { ...focused.profiles[0].clock, visible: false, date: false };
  focused.profiles[0].greeting.visible = false;
  focused.profiles[0].search.visible = false;
  focused.profiles[0].shortcutsVisible = false;
  focused.profiles[0].widgets[1].size = 'wide';
  focused.profiles[0].habits = [savedHabit()];
  focused.profiles[0].events = [
    {
      id: 'weekly-review',
      text: 'A little time to plan the week',
      date: '2026-09-10',
      repeat: 'weekly',
      until: '2026-09-24',
      skipped: [],
    },
  ];
  await page.evaluate(
    (settings) => localStorage.setItem('still.settings.v1', JSON.stringify(settings)),
    focused,
  );
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Delete event: A little time to plan the week', exact: true }),
  ).toBeVisible();
  await mkdir('release/store-assets', { recursive: true });
  await page.screenshot({ path: 'release/store-assets/05-routines.png' });
});

test('imported habit ID new can be edited without creating a second habit', async ({ page }) => {
  const settings = base();
  settings.profiles[0].habits = [{ ...savedHabit(), id: 'new' }];
  await seed(page, settings);
  await page.getByRole('button', { name: 'Edit habit: Read a few pages', exact: true }).click();
  await page.getByLabel('Habit name', { exact: true }).fill('Read a chapter');
  await page.getByRole('button', { name: 'Save habit', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Read a chapter', exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('still.settings.v1')!).profiles[0].habits.length,
    ),
  ).toBe(1);
});

test.describe('local civil days', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });
  test('habit and calendar dates reconcile at local midnight rather than UTC midnight', async ({
    page,
  }) => {
    const settings = base();
    settings.profiles[0].habits = [{ ...savedHabit(), days: [0, 1, 2, 3, 4, 5, 6] }];
    await seed(page, settings, '2026-09-10T06:30:00Z');
    const habits = page.getByRole('article', { name: 'Habits', exact: true });
    await expect(habits.locator('.habit-today')).toHaveAttribute(
      'aria-label',
      /Wednesday, September 9, 2026/,
    );
    await page.clock.setFixedTime(new Date('2026-09-10T07:01:00Z'));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(habits.locator('.habit-today')).toHaveAttribute(
      'aria-label',
      /Thursday, September 10, 2026/,
    );
    await expect(
      page.getByRole('article', { name: 'Calendar', exact: true }).locator('[aria-current="date"]'),
    ).toHaveAttribute('data-date', '2026-09-10');
  });
});
