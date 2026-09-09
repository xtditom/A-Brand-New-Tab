import { describe, expect, it } from 'vitest';
import { formatDuration, localDate, timerValue } from '../../src/services/time';
import type { TimerState } from '../../src/services/schema';
describe('sleep-safe timers', () => {
  const timer: TimerState = {
    mode: 'countdown',
    duration: 300,
    remaining: 300000,
    startedAt: 1000,
  };
  it('computes from elapsed wall time, not tick counts', () =>
    expect(timerValue(timer, 121000)).toBe(180000));
  it('clamps expired countdowns', () => expect(timerValue(timer, 999999)).toBe(0));
  it('keeps paused timers stable', () =>
    expect(timerValue({ ...timer, startedAt: null }, 999999)).toBe(300000));
  it('accumulates stopwatch time and caps at 24 hours', () => {
    expect(timerValue({ ...timer, mode: 'stopwatch', remaining: 2000 }, 6000)).toBe(7000);
    expect(timerValue({ ...timer, mode: 'stopwatch' }, 999999999)).toBe(86400000);
  });
  it('tolerates backward clock movement', () => expect(timerValue(timer, 500)).toBe(300000));
  it('formats elapsed time and local dates', () => {
    expect(formatDuration(300000)).toBe('05:00');
    expect(formatDuration(3661000)).toBe('1:01:01');
    expect(formatDuration(1)).toBe('00:01');
    expect(localDate(new Date(2026, 8, 9, 23))).toBe('2026-09-09');
  });
});
