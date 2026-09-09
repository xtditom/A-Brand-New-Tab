import { useEffect, useState } from 'preact/hooks';
import type { TimerState } from './schema';

export function timerValue(timer: TimerState, now = Date.now()): number {
  const elapsed = timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt);
  return timer.mode === 'stopwatch'
    ? Math.min(86400000, timer.remaining + elapsed)
    : Math.max(0, timer.remaining - elapsed);
}
export function formatDuration(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
// Stop ticking hidden tabs; timestamps reconcile immediately when visible again.
export function useNow(interval = 60000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      setNow(Date.now());
      if (!document.hidden) timer = setTimeout(tick, interval - (Date.now() % interval) + 10);
    };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [interval]);
  return now;
}

export function usePageVisible() {
  const [visible, setVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return visible;
}
