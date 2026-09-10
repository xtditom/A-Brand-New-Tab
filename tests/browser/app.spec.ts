import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { defaultSettings } from '../../src/services/schema';

async function openSettings(page: Page, section?: string) {
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  if (section)
    await page
      .getByRole('navigation', { name: 'Customization sections' })
      .getByRole('button', { name: section, exact: true })
      .click();
}
async function closeSettings(page: Page) {
  await page.getByRole('button', { name: 'Close dialog' }).click();
}
async function enableWidgets(page: Page, names: string[]) {
  await openSettings(page, 'Widgets');
  for (const name of names) await page.getByRole('switch', { name, exact: false }).check();
  await closeSettings(page);
}
test('minimal default, zero external requests, accessible desktop and mobile', async ({ page }) => {
  const external: string[] = [];
  const errors: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1:4173')) external.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Good/ })).toBeVisible();
  await expect(page.getByRole('searchbox')).toBeVisible();
  await expect(page.locator('.widget-card')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'GitHub' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: 'test-results/still-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: 'test-results/still-mobile.png' });
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
test('theme, appearance, analog clock, greeting and settings persist', async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: 'test-results/still-appearance-light.png' });
  await page
    .getByRole('navigation', { name: 'Customization sections' })
    .getByRole('button', { name: 'Widgets', exact: true })
    .click();
  await page.getByLabel('Clock style').selectOption('analog');
  await page.getByLabel('Your first name').fill('Alex');
  await closeSettings(page);
  await page.reload();
  await expect(page.locator('.analog-clock')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Alex/ })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
test('tasks, notes and focus persist; controls arrange and resize widgets', async ({ page }) => {
  await page.goto('/');
  await enableWidgets(page, ['Tasks', 'Quick notes', 'Daily focus']);
  await page.getByLabel('New task', { exact: true }).fill('Ship a thoughtful new tab');
  await page.getByRole('button', { name: 'Add task', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Ship a thoughtful new tab' }).check();
  await page
    .getByRole('textbox', { name: 'Quick notes', exact: true })
    .fill('<script>not executable</script>\nA thought worth keeping.');
  await page
    .getByRole('textbox', { name: 'Daily focus', exact: true })
    .fill('Finish the important thing');
  await page.getByRole('button', { name: 'Mark complete' }).click();
  await page.getByRole('button', { name: 'Arrange', exact: true }).click();
  await page.getByRole('button', { name: 'Move Tasks later' }).click();
  await expect(page.locator('.widget-card').first()).toHaveAttribute('aria-label', 'Quick notes');
  await page.getByRole('button', { name: 'Resize Quick notes' }).click();
  await expect(page.getByRole('article', { name: 'Quick notes' })).toHaveClass(/widget-wide/);
  await page.getByRole('button', { name: 'Done arranging' }).click();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Ship a thoughtful new tab' })).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Quick notes', exact: true })).toHaveValue(
    '<script>not executable</script>\nA thought worth keeping.',
  );
  await expect(page.getByRole('button', { name: 'You did it. Nicely done.' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: 'test-results/still-workspace.png' });
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('custom shortcut validation, editing, ordering, and encoded search navigation', async ({
  page,
}) => {
  await page.goto('/');
  await openSettings(page, 'Shortcuts');
  await page.getByLabel('Name', { exact: true }).fill('Unsafe');
  await page.getByLabel('Website URL').fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Add shortcut', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('HTTP or HTTPS');
  await page.getByLabel('Name', { exact: true }).fill('Docs');
  await page.getByLabel('Website URL').fill('example.com/docs');
  await page.getByRole('button', { name: 'Add shortcut', exact: true }).click();
  await page.getByRole('button', { name: 'Edit Docs', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('My docs');
  await page.getByRole('button', { name: 'Save shortcut' }).click();
  await closeSettings(page);
  await expect(page.getByRole('link', { name: 'My docs' })).toHaveAttribute(
    'href',
    'https://example.com/docs',
  );
  await page.getByRole('combobox', { name: 'Search engine' }).selectOption('google');
  let target = '';
  await page.route('https://www.google.com/**', (route) => {
    target = route.request().url();
    return route.fulfill({ body: '<h1>Search destination</h1>', contentType: 'text/html' });
  });
  await page.getByRole('searchbox').fill('privacy & quiet');
  await page.getByRole('button', { name: 'Submit search' }).click();
  await expect.poll(() => target).toContain('q=privacy%20%26%20quiet');
});
test('palette supports keyboard operation and focus restoration', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open command palette', exact: true }).focus();
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox', { name: 'Find a quick action' });
  await expect(input).toBeFocused();
  await input.fill('Add Quick notes');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('article', { name: 'Quick notes' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Open command palette', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('/');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(input).toBeFocused();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('searchbox')).toBeFocused();
});
test('independent profiles and cross-tab storage synchronization', async ({ page, context }) => {
  await page.goto('/');
  const other = await context.newPage();
  await other.goto('/');
  await enableWidgets(page, ['Quick notes']);
  await page.getByRole('textbox', { name: 'Quick notes', exact: true }).fill('Personal thought');
  await expect(other.getByRole('textbox', { name: 'Quick notes', exact: true })).toHaveValue(
    'Personal thought',
  );
  await openSettings(page, 'Profiles');
  await page.getByLabel('New profile name').fill('Work');
  await page.getByRole('button', { name: 'Create profile' }).click();
  await closeSettings(page);
  await expect(page.locator('.widget-card')).toHaveCount(0);
  await expect(other.getByRole('combobox', { name: 'Active profile' })).toContainText('Work');
  await enableWidgets(page, ['Quick notes']);
  await expect(page.getByRole('textbox', { name: 'Quick notes', exact: true })).toHaveValue('');
  await page.getByRole('textbox', { name: 'Quick notes', exact: true }).fill('Work thought');
  await page.getByRole('combobox', { name: 'Active profile' }).selectOption({ label: 'Personal' });
  await expect(page.getByRole('textbox', { name: 'Quick notes', exact: true })).toHaveValue(
    'Personal thought',
  );
});
test('all optional tools work offline with no script errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await enableWidgets(page, [
    'Focus timer',
    'Timer & stopwatch',
    'Calculator',
    'Calendar',
    'World clocks',
    'A moment of perspective',
  ]);
  await page.getByLabel('Calculation', { exact: true }).fill('(24 + 18) * 2');
  await page.getByRole('button', { name: 'Calculate', exact: true }).click();
  await expect(page.locator('.calculation-result output')).toHaveText('84');
  await page.getByLabel('New calendar event').fill('A fresh start');
  await page.getByRole('button', { name: 'Add event', exact: true }).click();
  await expect(page.getByText('A fresh start', { exact: true })).toBeVisible();
  const timer = page.getByRole('article', { name: 'Timer & stopwatch' });
  await timer.getByRole('button', { name: 'Stopwatch', exact: true }).click();
  await timer.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(timer.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.reload();
  await expect(timer.getByRole('button', { name: 'Pause' })).toBeVisible();
  await timer.getByRole('button', { name: 'Pause' }).click();
  await page.getByLabel('Add time zone').fill('Europe/Paris');
  await page.getByRole('button', { name: 'Add world clock' }).click();
  await expect(page.getByText('Paris', { exact: true })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(errors).toEqual([]);
});
test('corrupt storage is preserved until explicit reset', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('still.settings.v1', '{broken'));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('preserved');
  await openSettings(page);
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem('still.settings.v1'))).toBe('{broken');
  await page
    .getByRole('navigation', { name: 'Customization sections' })
    .getByRole('button', { name: 'Your data' })
    .click();
  await page.getByRole('button', { name: 'Reset everything' }).click();
  await page.getByRole('button', { name: 'Keep my data' }).click();
  expect(await page.evaluate(() => localStorage.getItem('still.settings.v1'))).toBe('{broken');
  await page.getByRole('button', { name: 'Reset everything' }).click();
  await page.getByRole('button', { name: 'Delete all data' }).click();
  await expect(page.getByText('Everything has been reset. A fresh start.')).toBeVisible();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('still.settings.v1')!).version),
  ).toBe(3);
});
test('malformed imports preserve data, valid backup restore requires confirmation', async ({
  page,
}) => {
  await page.goto('/');
  await openSettings(page, 'Your data');
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  });
  await expect(page.getByText(/not a supported Still backup/)).toBeVisible();
  const settings = defaultSettings();
  settings.profiles[0].name = 'Restored';
  settings.profiles[0].notes = 'Backup note';
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        format: 'still-backup',
        version: 1,
        exportedAt: '2026-09-09',
        settings,
        images: [],
      }),
    ),
  });
  await expect(page.getByText('Replace your current data?')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('still.settings.v1'))).toBeNull();
  await page.getByRole('button', { name: 'Restore this backup' }).click();
  await expect(page.getByText('Backup restored successfully.')).toBeVisible();
  await closeSettings(page);
  await expect(page.getByRole('combobox', { name: 'Active profile' })).toContainText('Restored');
});

test('every settings section is accessible in light and dark themes', async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
  for (const theme of ['Light', 'Dark']) {
    const navigation = page.getByRole('navigation', { name: 'Customization sections' });
    await navigation.getByRole('button', { name: 'Appearance', exact: true }).click();
    await page.getByRole('button', { name: theme, exact: true }).click();
    for (const section of [
      'Appearance',
      'Widgets',
      'Shortcuts',
      'Profiles',
      'Online',
      'Your data',
    ]) {
      await navigation.getByRole('button', { name: section, exact: true }).click();
      const violations = (await new AxeBuilder({ page }).analyze()).violations;
      expect(
        violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
        `${theme}: ${section}`,
      ).toEqual([]);
    }
  }
});

test('large text, reduced motion, and keyboard dialog focus work on a narrow screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await openSettings(page);
  await page.getByRole('slider', { name: 'Text size', exact: true }).focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Customize', exact: true })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.hero').evaluate((el) => getComputedStyle(el).animationName)).toBe(
    'none',
  );
  await openSettings(page, 'Widgets');
  await page.getByRole('switch', { name: 'Show seconds', exact: true }).check();
  await closeSettings(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
