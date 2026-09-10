import { useLayoutEffect, useRef } from 'preact/hooks';
import type { CalendarEvent } from '../../services/routines-schema';
import {
  addDays,
  addMonths,
  dateLabel,
  monthDays,
  weekday,
  MIN_DATE,
  MAX_DATE,
} from '../../services/dates';
import { calendarKey, occursOn } from '../../services/routines';
import { Icon } from '../../components/Icon';
export default function CalendarDays({
  selected,
  today,
  events,
  onSelect,
}: {
  selected: string;
  today: string;
  events: CalendarEvent[];
  onSelect: (date: string) => void;
}) {
  const first = `${selected.slice(0, 7)}-01`;
  const grid = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);
  useLayoutEffect(() => {
    if (focusPending.current) {
      grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
      focusPending.current = false;
    }
  }, [selected]);
  return (
    <>
      <div class="calendar-heading">
        <button
          class="icon-button"
          aria-label="Previous month"
          disabled={selected.slice(0, 7) === MIN_DATE.slice(0, 7)}
          onClick={() => onSelect(addMonths(selected, -1))}
        >
          <Icon name="chevron" className="flip" size={16} />
        </button>
        <span aria-live="polite">
          {new Date(`${first}T12:00:00Z`).toLocaleDateString(undefined, {
            timeZone: 'UTC',
            month: 'long',
            year: 'numeric',
          })}
        </span>
        <button
          class="icon-button"
          aria-label="Next month"
          disabled={selected.slice(0, 7) === MAX_DATE.slice(0, 7)}
          onClick={() => onSelect(addMonths(selected, 1))}
        >
          <Icon name="chevron" size={16} />
        </button>
      </div>
      <div
        class="calendar-grid"
        ref={grid}
        role="group"
        aria-label="Calendar dates"
        aria-describedby="calendar-keyboard-help"
      >
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
          <span class="day-label" key={`weekday-${index}`} aria-hidden="true">
            {day}
          </span>
        ))}
        {Array.from({ length: (weekday(first) + 6) % 7 }, (_, index) => (
          <span key={`empty-${index}`} />
        ))}
        {Array.from({ length: monthDays(first) }, (_, index) => {
          const date = addDays(first, index),
            hasEvents = events.some((event) => occursOn(event, date));
          return (
            <button
              key={date}
              data-date={date}
              class={`${date === today ? 'today' : ''} ${hasEvents ? 'has-events' : ''}`}
              tabIndex={date === selected ? 0 : -1}
              aria-current={date === today ? 'date' : undefined}
              aria-label={`${dateLabel(date)}${hasEvents ? ', has events' : ''}`}
              aria-pressed={date === selected}
              onClick={() => onSelect(date)}
              onKeyDown={(event) => {
                const next =
                  event.key === 'PageUp' || event.key === 'PageDown'
                    ? addMonths(date, (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1))
                    : calendarKey(date, event.key);
                if (next) {
                  event.preventDefault();
                  if (next !== date) {
                    focusPending.current = true;
                    onSelect(next);
                  }
                }
              }}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <p class="sr-only" id="calendar-keyboard-help">
        Arrow keys move by day or week. Home and End move within the week. Page Up and Page Down
        change months; hold Shift to change years.
      </p>
    </>
  );
}
