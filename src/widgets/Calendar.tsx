import { useState } from 'preact/hooks';
import { newId, type Profile } from '../services/schema';
import { localDate, useNow } from '../services/time';
import { updateProfile } from '../services/store';
import { Icon } from '../components/Icon';
export default function Calendar({ profile }: { profile: Profile }) {
  const today = new Date(useNow());
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(localDate(today));
  const [draft, setDraft] = useState('');
  const offset = (month.getDay() + 6) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const events = profile.events.filter((e) => e.date === selected);
  return (
    <div class="calendar-widget">
      <div class="calendar-heading">
        <button
          class="icon-button"
          aria-label="Previous month"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
        >
          <Icon name="chevron" className="flip" size={16} />
        </button>
        <span>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
        <button
          class="icon-button"
          aria-label="Next month"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
        >
          <Icon name="chevron" size={16} />
        </button>
      </div>
      <div class="calendar-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span class="day-label" key={`d${i}`} aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`empty${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = localDate(new Date(month.getFullYear(), month.getMonth(), i + 1));
          const hasEvents = profile.events.some((e) => e.date === date);
          return (
            <button
              key={date}
              class={`${date === localDate(today) ? 'today' : ''} ${hasEvents ? 'has-events' : ''}`}
              aria-label={`${date}${hasEvents ? ', has events' : ''}`}
              aria-pressed={date === selected}
              onClick={() => setSelected(date)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div class="event-heading">
        <span class="widget-caption">
          {new Date(`${selected}T12:00:00`).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
          })}
        </span>
        <button
          class="text-button"
          onClick={() => {
            setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
            setSelected(localDate(today));
          }}
        >
          Today
        </button>
      </div>
      {events.length ? (
        <ul class="event-list">
          {events.map((event) => (
            <li key={event.id}>
              <span>{event.text}</span>
              <button
                class="icon-button"
                aria-label={`Delete event: ${event.text}`}
                onClick={() =>
                  updateProfile(profile.id, (p) => ({
                    ...p,
                    events: p.events.filter((e) => e.id !== event.id),
                  }))
                }
              >
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p class="widget-caption">A little room in your day.</p>
      )}
      <form
        class="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            draft.trim() &&
            updateProfile(profile.id, (p) => ({
              ...p,
              events: [...p.events, { id: newId(), date: selected, text: draft.trim() }],
            }))
          )
            setDraft('');
        }}
      >
        <input
          aria-label="New calendar event"
          placeholder="Add a local event…"
          maxLength={120}
          value={draft}
          disabled={profile.events.length >= 200}
          onInput={(e) => setDraft(e.currentTarget.value)}
        />
        <button
          class="icon-button"
          aria-label="Add event"
          disabled={!draft.trim() || profile.events.length >= 200}
        >
          <Icon name="plus" size={16} />
        </button>
      </form>
    </div>
  );
}
