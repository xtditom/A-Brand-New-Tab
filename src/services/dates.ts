// Civil-date arithmetic uses UTC components so a local DST day is never 23/25 hours.
export const DAY_MS = 86400000;
export const MIN_DATE = '0001-01-01';
export const MAX_DATE = '9999-12-31';
export function validDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= MIN_DATE &&
    value <= MAX_DATE &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export const dateNumber = (value: string) => Math.floor(Date.parse(`${value}T00:00:00Z`) / DAY_MS);
export function addDays(value: string, count: number): string {
  const day = Math.max(
    dateNumber(MIN_DATE),
    Math.min(dateNumber(MAX_DATE), dateNumber(value) + count),
  );
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}
export const weekday = (value: string) => new Date(`${value}T00:00:00Z`).getUTCDay();
export function monthDays(value: string): number {
  const date = new Date(`${value.slice(0, 7)}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return date.getUTCDate();
}
export function addMonths(value: string, months: number): string {
  const date = new Date(`${value.slice(0, 7)}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  if (date.getUTCFullYear() < 1) return MIN_DATE;
  if (date.getUTCFullYear() > 9999) return MAX_DATE;
  const first = date.toISOString().slice(0, 10);
  return `${first.slice(0, 7)}-${String(Math.min(Number(value.slice(8)), monthDays(first))).padStart(2, '0')}`;
}
export function dateLabel(value: string) {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
