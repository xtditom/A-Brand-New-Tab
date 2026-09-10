import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  dateNumber,
  monthDays,
  validDate,
  weekday,
} from '../../src/services/dates';
import {
  eventSchema,
  habitSchema,
  type CalendarEvent,
  type Habit,
} from '../../src/services/routines-schema';
import { calendarKey, habitStats, occursOn, toggleCheckIn } from '../../src/services/routines';
import {
  defaultSettings,
  persistedSettingsSchema,
  settingsSchema,
} from '../../src/services/schema';
import { parseBackup } from '../../src/services/backup';
const event = (repeat: CalendarEvent['repeat'], date = '2026-01-31'): CalendarEvent => ({
  id: 'event',
  text: 'Routine',
  date,
  repeat,
  until: null,
  skipped: [],
});
const habit = (days = [0, 1, 2, 3, 4, 5, 6]): Habit => ({
  id: 'habit',
  name: 'Read',
  start: '2026-01-01',
  days,
  completed: [],
});
describe('civil dates', () => {
  it.each(['2026-02-29', '2026-04-31', '2026-1-01', 'garbage', '0000-01-01', '10000-01-01'])(
    'rejects invalid date %s',
    (value) => expect(validDate(value)).toBe(false),
  );
  it('handles leap days, old years and month clamping', () => {
    expect(validDate('2024-02-29')).toBe(true);
    expect(validDate('0099-01-01')).toBe(true);
    expect(monthDays('2024-02-01')).toBe(29);
    expect(monthDays('2026-02-01')).toBe(28);
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('0099-12-31', 1)).toBe('0100-01-31');
    expect(addMonths('9999-12-31', 1)).toBe('9999-12-31');
    expect(addDays('0001-01-01', -1)).toBe('0001-01-01');
    expect(addDays('9999-12-31', 1)).toBe('9999-12-31');
  });
  it('uses day arithmetic across daylight-saving transitions and year boundaries', () => {
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-11-01', 1)).toBe('2026-11-02');
    expect(dateNumber('2026-03-09') - dateNumber('2026-03-08')).toBe(1);
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
    expect(weekday('2026-09-10')).toBe(4);
  });
  it('navigates day, week and Monday-first week boundaries', () => {
    expect(calendarKey('2026-09-10', 'Home')).toBe('2026-09-07');
    expect(calendarKey('2026-09-10', 'End')).toBe('2026-09-13');
    expect(calendarKey('2026-09-01', 'ArrowLeft')).toBe('2026-08-31');
    expect(calendarKey('2026-09-10', 'ArrowDown')).toBe('2026-09-17');
    expect(calendarKey('2026-09-10', 'Enter')).toBeNull();
  });
});
describe('recurring local events', () => {
  it('keeps single events single and honors daily start/end/exceptions', () => {
    expect(occursOn(event('none'), '2026-02-01')).toBe(false);
    expect(occursOn(event('none'), '2026-01-31')).toBe(true);
    const series = { ...event('daily'), until: '2026-02-02', skipped: ['2026-02-01'] };
    expect(occursOn(series, '2026-01-30')).toBe(false);
    expect(occursOn(series, '2026-01-31')).toBe(true);
    expect(occursOn(series, '2026-02-01')).toBe(false);
    expect(occursOn(series, '2026-02-02')).toBe(true);
    expect(occursOn(series, '2026-02-03')).toBe(false);
  });
  it('handles weekdays and weekly intervals across DST', () => {
    expect(occursOn(event('weekdays'), '2026-01-31')).toBe(false);
    expect(occursOn(event('weekdays'), '2026-02-02')).toBe(true);
    expect(occursOn(event('weekly', '2026-03-01'), '2026-03-08')).toBe(true);
    expect(occursOn(event('weekly', '2026-03-01'), '2026-03-09')).toBe(false);
  });
  it('skips short months and non-leap years without shifting dates', () => {
    expect(occursOn(event('monthly'), '2026-02-28')).toBe(false);
    expect(occursOn(event('monthly'), '2026-03-31')).toBe(true);
    expect(occursOn(event('yearly', '2024-02-29'), '2025-02-28')).toBe(false);
    expect(occursOn(event('yearly', '2024-02-29'), '2028-02-29')).toBe(true);
  });
  it('rejects backwards ends, oversized exceptions, duplicates and invalid schedules', () => {
    expect(eventSchema.safeParse({ ...event('daily'), until: '2025-01-01' }).success).toBe(false);
    expect(
      eventSchema.safeParse({ ...event('daily'), skipped: ['2026-02-01', '2026-02-01'] }).success,
    ).toBe(false);
    expect(eventSchema.safeParse({ ...event('daily'), skipped: ['2025-01-01'] }).success).toBe(
      false,
    );
    expect(
      eventSchema.safeParse({
        ...event('daily'),
        skipped: Array.from({ length: 367 }, (_, i) => addDays('2026-01-31', i)),
      }).success,
    ).toBe(false);
    expect(eventSchema.safeParse({ ...event('daily'), repeat: 'execute' }).success).toBe(false);
  });
});
describe('habit progress', () => {
  it('does not break a streak for off-days or an unfinished today', () => {
    const value = { ...habit([1, 2, 3, 4, 5]), completed: ['2026-09-03', '2026-09-04'] };
    expect(habitStats(value, '2026-09-06')).toEqual({ streak: 2, done: 2, total: 5 });
    expect(habitStats(value, '2026-09-07').streak).toBe(2);
    expect(habitStats(value, '2026-09-08').streak).toBe(0);
  });
  it('does not count old completions on unscheduled or future days', () => {
    const value = {
      ...habit([1, 2, 3, 4, 5]),
      completed: ['2026-09-05', '2026-09-10', '2026-09-11'],
    };
    expect(habitStats(value, '2026-09-10')).toEqual({ streak: 1, done: 1, total: 5 });
  });
  it('allows correction of recent scheduled check-ins and trims old history', () => {
    const value = { ...habit(), start: '2024-01-01', completed: ['2024-01-01', '2026-09-09'] };
    const next = toggleCheckIn(value, '2026-09-10', '2026-09-10');
    expect(next.completed).toEqual(['2026-09-09', '2026-09-10']);
    expect(toggleCheckIn(next, '2026-09-09', '2026-09-10').completed).toEqual(['2026-09-10']);
    expect(toggleCheckIn(next, '2026-09-03', '2026-09-10')).toBe(next);
    expect(toggleCheckIn(next, '2026-09-11', '2026-09-10')).toBe(next);
    const fresh = { ...habit(), start: '2026-09-10' };
    expect(toggleCheckIn(fresh, '2026-09-09', '2026-09-10')).toBe(fresh);
  });
  it('bounds a complete year of history and rejects malformed habits', () => {
    const value = {
      ...habit(),
      start: '2025-01-01',
      completed: Array.from({ length: 366 }, (_, i) => addDays('2026-09-10', -i)),
    };
    expect(habitStats(value, '2026-09-10').streak).toBe(366);
    expect(habitSchema.safeParse(value).success).toBe(true);
    expect(habitSchema.safeParse({ ...value, days: [] }).success).toBe(false);
    expect(habitSchema.safeParse({ ...value, days: [1, 1] }).success).toBe(false);
    expect(
      habitSchema.safeParse({ ...value, completed: [...value.completed, '2026-09-10'] }).success,
    ).toBe(false);
    expect(habitSchema.safeParse({ ...value, completed: ['2024-12-31'] }).success).toBe(false);
  });
});
describe('routine upgrades and backup safety', () => {
  it.each([1, 2])(
    'migrates version %i without changing old event semantics or the source',
    (version) => {
      const old = JSON.parse(JSON.stringify(defaultSettings()));
      old.version = version;
      delete old.profiles[0].habits;
      old.profiles[0].events = [{ id: 'event', date: '2026-09-10', text: 'Existing event' }];
      const migrated = persistedSettingsSchema.parse(old);
      expect(migrated.version).toBe(3);
      expect(migrated.profiles[0].habits).toEqual([]);
      expect(migrated.profiles[0].events[0].repeat).toBe('none');
      expect(old.profiles[0].events[0]).not.toHaveProperty('repeat');
      expect(old.version).toBe(version);
    },
  );
  it('round-trips routines, series and skipped dates without importing consent', () => {
    const settings = defaultSettings();
    settings.profiles[0].habits = [habit()];
    settings.profiles[0].events = [{ ...event('weekly'), skipped: ['2026-02-07'] }];
    const result = parseBackup(
      JSON.stringify({
        format: 'still-backup',
        version: 1,
        exportedAt: '',
        settings,
        images: [],
        connections: { weather: true },
      }),
    );
    expect(result.settings).toEqual(settings);
    expect(result).not.toHaveProperty('connections');
    expect(
      settingsSchema.safeParse({
        ...settings,
        profiles: [
          {
            ...settings.profiles[0],
            habits: Array.from({ length: 13 }, (_, i) => ({ ...habit(), id: `h${i}` })),
          },
        ],
      }).success,
    ).toBe(false);
  });
});
