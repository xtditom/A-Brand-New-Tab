import { useState } from 'preact/hooks';
import type { Profile } from '../../services/schema';
import { repeatRules } from '../../services/routines-schema';
import { occursOn } from '../../services/routines';
import { updateProfile } from '../../services/store';
import { Icon } from '../../components/Icon';
export default function EventList({ profile, selected }: { profile: Profile; selected: string }) {
  const [removing, setRemoving] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const events = profile.events.filter((event) => occursOn(event, selected));
  const skipped = profile.events.filter(
    (event) => event.skipped.includes(selected) && occursOn({ ...event, skipped: [] }, selected),
  );
  const target = events.find((event) => event.id === removing);
  const remove = (id: string) =>
    updateProfile(profile.id, (p) => ({
      ...p,
      events: p.events.filter((event) => event.id !== id),
    }));
  return (
    <>
      {events.length ? (
        <ul class="event-list">
          {events.map((event) => (
            <li key={event.id}>
              <span>
                {event.text}
                {event.repeat !== 'none' && (
                  <small class="event-repeat">
                    {repeatRules[event.repeat]}
                    {event.until ? ` · through ${event.until}` : ''}
                  </small>
                )}
              </span>
              <button
                class="icon-button"
                aria-label={`Delete event: ${event.text}`}
                onClick={() => {
                  if (event.repeat === 'none') {
                    if (remove(event.id)) setStatus('Event deleted.');
                  } else setRemoving(event.id);
                }}
              >
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p class="widget-caption">A little room in your day.</p>
      )}
      {target && (
        <div class="inline-confirm">
          <h4>Remove {target.text}?</h4>
          <p>Skip only {selected}, or delete every occurrence in this series.</p>
          <div class="button-row">
            <button
              class="button small"
              disabled={target.skipped.length >= 366}
              onClick={() => {
                if (
                  updateProfile(profile.id, (p) => ({
                    ...p,
                    events: p.events.map((event) =>
                      event.id === target.id
                        ? { ...event, skipped: [...new Set([...event.skipped, selected])].sort() }
                        : event,
                    ),
                  }))
                ) {
                  setRemoving(null);
                  setStatus('This date was skipped. The series is kept.');
                }
              }}
            >
              Skip this date
            </button>
            <button
              class="button small danger"
              onClick={() => {
                if (remove(target.id)) {
                  setRemoving(null);
                  setStatus('Series deleted.');
                }
              }}
            >
              Delete entire series
            </button>
            <button class="button small" onClick={() => setRemoving(null)}>
              Cancel
            </button>
          </div>
          {target.skipped.length >= 366 && (
            <p>
              366 skipped dates reached. Restore a skipped date to make room, or delete the series.
            </p>
          )}
        </div>
      )}
      {skipped.length > 0 && (
        <details class="routine-help">
          <summary>Skipped on this date ({skipped.length})</summary>
          <ul>
            {skipped.map((event) => (
              <li key={event.id}>
                <button
                  class="text-button"
                  onClick={() => {
                    if (
                      updateProfile(profile.id, (p) => ({
                        ...p,
                        events: p.events.map((item) =>
                          item.id === event.id
                            ? { ...item, skipped: item.skipped.filter((date) => date !== selected) }
                            : item,
                        ),
                      }))
                    )
                      setStatus('Occurrence restored.');
                  }}
                >
                  Restore event: {event.text}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p class="sr-only" role="status">
        {status}
      </p>
    </>
  );
}
