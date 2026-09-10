import { useState } from 'preact/hooks';
import { newId, type Profile } from '../../services/schema';
import { eventSchema, repeatRules, type CalendarEvent } from '../../services/routines-schema';
import { updateProfile } from '../../services/store';
import { MAX_DATE } from '../../services/dates';
import { Icon } from '../../components/Icon';
export default function EventForm({ profile, selected }: { profile: Profile; selected: string }) {
  const [draft, setDraft] = useState('');
  const [repeat, setRepeat] = useState<CalendarEvent['repeat']>('none');
  const [until, setUntil] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  return (
    <form
      class="event-form"
      onSubmit={(event) => {
        event.preventDefault();
        setError('');
        setStatus('');
        const result = eventSchema.safeParse({
          id: newId(),
          date: selected,
          text: draft.trim(),
          repeat,
          until: repeat === 'none' ? null : until || null,
          skipped: [],
        });
        if (!result.success) {
          setError(
            'Check the event name and end date. End dates cannot be before the selected date.',
          );
          return;
        }
        if (updateProfile(profile.id, (p) => ({ ...p, events: [...p.events, result.data] }))) {
          setStatus(
            `${result.data.text} saved${repeat === 'none' ? '.' : ' as a recurring event.'}`,
          );
          setDraft('');
          setUntil('');
          setRepeat('none');
        }
      }}
    >
      <div class="inline-form">
        <input
          aria-label="New calendar event"
          placeholder="Add a local event…"
          maxLength={120}
          value={draft}
          disabled={profile.events.length >= 200}
          onInput={(event) => setDraft(event.currentTarget.value)}
        />
        <button
          class="icon-button"
          aria-label="Add event"
          disabled={!draft.trim() || profile.events.length >= 200}
        >
          <Icon name="plus" size={16} />
        </button>
      </div>
      <label class="field">
        Repeat
        <select
          value={repeat}
          onChange={(event) => setRepeat(event.currentTarget.value as CalendarEvent['repeat'])}
        >
          {Object.entries(repeatRules).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {repeat !== 'none' && (
        <label class="field">
          Repeat until (optional)
          <input
            type="date"
            min={selected}
            max={MAX_DATE}
            value={until}
            onInput={(event) => setUntil(event.currentTarget.value)}
          />
          <small>Includes this end date. Leave empty to keep repeating.</small>
        </label>
      )}
      {repeat === 'monthly' && <p class="widget-caption">Months without this day are skipped.</p>}
      {repeat === 'yearly' && selected.slice(5) === '02-29' && (
        <p class="widget-caption">February 29 repeats in leap years only.</p>
      )}
      {repeat === 'weekdays' && (
        <p class="widget-caption">Monday to Friday, starting on or after the selected date.</p>
      )}
      {profile.events.length >= 200 && (
        <p class="widget-caption">
          200 events or series in this profile. Delete one to add another.
        </p>
      )}
      {status && (
        <p class="widget-caption" role="status">
          {status}
        </p>
      )}
      {error && (
        <p class="widget-caption" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
