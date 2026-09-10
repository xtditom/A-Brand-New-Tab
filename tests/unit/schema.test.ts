import { describe, expect, it } from 'vitest';
import { defaultSettings, safeUrl, settingsSchema } from '../../src/services/schema';
import { parseBackup } from '../../src/services/backup';

describe('versioned settings', () => {
  it('starts with a valid, minimal, offline profile', () => {
    const s = defaultSettings();
    expect(settingsSchema.parse(s)).toEqual(s);
    expect(s.profiles[0].widgets).toHaveLength(0);
    expect(s.profiles[0].search.engine).toBe('duckduckgo');
  });
  it.each([
    'javascript:alert(1)',
    'data:text/html,hello',
    'file:///etc/passwd',
    'chrome://history',
    'https://user:pass@example.com',
    '//example.com',
    'not a url',
  ])('rejects unsafe shortcut %s', (url) => expect(safeUrl(url)).toBeNull());
  it.each(['https://example.com/', 'http://localhost:3000/', 'https://example.com/?q=a%20b'])(
    'allows safe URL %s',
    (url) => expect(safeUrl(url)).toBe(url),
  );
  it('rejects unsafe imported shortcuts', () => {
    const s = defaultSettings();
    s.profiles[0].shortcuts[0].url = 'javascript:alert(1)';
    expect(settingsSchema.safeParse(s).success).toBe(false);
  });
  it('rejects a future schema', () =>
    expect(settingsSchema.safeParse({ ...defaultSettings(), version: 99 }).success).toBe(false));
  it('rejects broken active profile references and duplicate profile IDs', () => {
    const s = defaultSettings();
    expect(settingsSchema.safeParse({ ...s, activeProfile: 'missing' }).success).toBe(false);
    expect(
      settingsSchema.safeParse({ ...s, profiles: [s.profiles[0], s.profiles[0]] }).success,
    ).toBe(false);
  });
  it('rejects unsafe colors, oversized notes, and duplicate widgets', () => {
    const s = defaultSettings();
    s.profiles[0].appearance.accent = 'url(https://example.com)';
    expect(settingsSchema.safeParse(s).success).toBe(false);
    const b = defaultSettings();
    b.profiles[0].notes = 'x'.repeat(20001);
    expect(settingsSchema.safeParse(b).success).toBe(false);
    const c = defaultSettings();
    c.profiles[0].widgets = [
      { id: 'notes', size: 'normal' },
      { id: 'notes', size: 'wide' },
    ];
    expect(settingsSchema.safeParse(c).success).toBe(false);
  });
  it('rejects invalid dates and time zones', () => {
    const s = defaultSettings();
    s.profiles[0].events = [
      {
        id: 'event',
        date: '2026-02-30',
        text: 'Invalid',
        repeat: 'none',
        until: null,
        skipped: [],
      },
    ];
    expect(settingsSchema.safeParse(s).success).toBe(false);
    s.profiles[0].events = [];
    s.profiles[0].zones = ['Moon/Crater'];
    expect(settingsSchema.safeParse(s).success).toBe(false);
  });
});
describe('backup boundary', () => {
  const backup = () => ({
    format: 'still-backup',
    version: 1,
    exportedAt: '2026-09-09',
    settings: defaultSettings(),
    images: [],
  });
  it('round-trips profile content without HTML interpretation', () => {
    const b = backup();
    b.settings.profiles[0].notes = '<script>alert(1)</script>';
    expect(parseBackup(JSON.stringify(b)).settings).toEqual(b.settings);
  });
  it('rejects non-backups and malformed JSON', () => {
    expect(() => parseBackup('{}')).toThrow();
    expect(() => parseBackup('{')).toThrow();
  });
  it('rejects missing images and external image references', () => {
    const b = backup();
    b.settings.profiles[0].appearance.imageIds = ['missing'];
    expect(() => parseBackup(JSON.stringify(b))).toThrow('missing');
    expect(() =>
      parseBackup(
        JSON.stringify({ ...backup(), images: [{ id: 'a', data: 'https://example.com/a.png' }] }),
      ),
    ).toThrow();
  });
  it('strips unknown properties instead of importing arbitrary settings', () => {
    const b = backup();
    const parsed = parseBackup(
      JSON.stringify({
        ...b,
        analytics: true,
        settings: { ...b.settings, remoteScript: 'evil.js' },
      }),
    );
    expect(parsed).not.toHaveProperty('analytics');
    expect(parsed.settings).not.toHaveProperty('remoteScript');
  });
});
