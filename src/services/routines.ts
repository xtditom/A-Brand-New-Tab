import { addDays, dateNumber, weekday } from './dates';
import type { CalendarEvent, Habit } from './routines-schema';
export function occursOn(event: CalendarEvent, date: string): boolean {
  if (date < event.date || (event.until && date > event.until) || event.skipped.includes(date))
    return false;
  switch (event.repeat) {
    case 'none':
      return date === event.date;
    case 'daily':
      return true;
    case 'weekdays':
      return weekday(date) >= 1 && weekday(date) <= 5;
    case 'weekly':
      return (dateNumber(date) - dateNumber(event.date)) % 7 === 0;
    case 'monthly':
      return date.slice(8) === event.date.slice(8);
    case 'yearly':
      return date.slice(5) === event.date.slice(5);
  }
}
export const habitDue = (habit: Habit, date: string) =>
  date >= habit.start && habit.days.includes(weekday(date));
export const recentDays = (today: string) =>
  Array.from({ length: 7 }, (_, index) => addDays(today, index - 6)).filter(
    (date, index, days) => days.indexOf(date) === index,
  );
export function habitStats(habit: Habit, today: string) {
  const completed = new Set(habit.completed);
  const scheduled = recentDays(today).filter((date) => habitDue(habit, date));
  let streak = 0;
  // Bounded to the retained 366-day window, independent of how old a habit is.
  for (let back = 0; back < 366; back++) {
    const date = addDays(today, -back);
    if (date < habit.start || (back > 0 && date === addDays(today, 1 - back))) break;
    if (!habitDue(habit, date)) continue;
    if (completed.has(date)) streak++;
    else if (back !== 0) break;
  }
  return {
    streak,
    done: scheduled.filter((date) => completed.has(date)).length,
    total: scheduled.length,
  };
}
export function toggleCheckIn(habit: Habit, date: string, today: string): Habit {
  if (!recentDays(today).includes(date) || !habitDue(habit, date)) return habit;
  const set = new Set(habit.completed.filter((day) => day >= addDays(today, -365) && day <= today));
  if (set.has(date)) set.delete(date);
  else set.add(date);
  return { ...habit, completed: [...set].sort() };
}
export function calendarKey(date: string, key: string): string | null {
  const mondayOffset = (weekday(date) + 6) % 7;
  const amount: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    ArrowDown: 7,
    Home: -mondayOffset,
    End: 6 - mondayOffset,
  };
  return Object.hasOwn(amount, key) ? addDays(date, amount[key]) : null;
}
