import { useState } from 'preact/hooks';
import type { Habit } from '../../services/routines-schema';
export const weekdays = [
  { id: 1, name: 'Monday', short: 'M' },
  { id: 2, name: 'Tuesday', short: 'T' },
  { id: 3, name: 'Wednesday', short: 'W' },
  { id: 4, name: 'Thursday', short: 'T' },
  { id: 5, name: 'Friday', short: 'F' },
  { id: 6, name: 'Saturday', short: 'S' },
  { id: 0, name: 'Sunday', short: 'S' },
];
export default function HabitEditor({
  habit,
  onSave,
  onCancel,
}: {
  habit?: Habit;
  onSave: (name: string, days: number[]) => boolean;
  onCancel: () => void;
}) {
  const [name, setName] = useState(habit?.name || '');
  const [days, setDays] = useState(habit?.days || [0, 1, 2, 3, 4, 5, 6]);
  return (
    <form
      class="habit-editor"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim() && days.length) onSave(name.trim(), days);
      }}
    >
      <label class="field">
        Habit name
        <input
          autoFocus
          value={name}
          maxLength={60}
          required
          placeholder="e.g. Read a few pages"
          onInput={(event) => setName(event.currentTarget.value)}
        />
      </label>
      <fieldset class="weekday-picker">
        <legend>Scheduled days</legend>
        <div class="habit-week">
          {weekdays.map((day) => (
            <label key={day.id} title={day.name}>
              <input
                type="checkbox"
                checked={days.includes(day.id)}
                aria-label={day.name}
                onChange={() =>
                  setDays((current) =>
                    current.includes(day.id)
                      ? current.filter((id) => id !== day.id)
                      : [...current, day.id],
                  )
                }
              />
              <span aria-hidden="true">{day.short}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {habit && (
        <p class="widget-caption">
          Changing scheduled days recalculates past progress and streaks. Check-in records are kept.
        </p>
      )}
      {!days.length && (
        <p class="widget-caption" role="status">
          Choose at least one scheduled day.
        </p>
      )}
      <div class="button-row">
        <button class="button small primary" disabled={!name.trim() || !days.length}>
          {habit ? 'Save habit' : 'Create habit'}
        </button>
        <button type="button" class="button small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
