import { useState, useRef, useLayoutEffect } from 'preact/hooks';
import { newId, type Profile } from '../../services/schema';
import { updateProfile } from '../../services/store';
import { localDate, useNow } from '../../services/time';
import { toggleCheckIn } from '../../services/routines';
import HabitEditor from './HabitEditor';
import HabitCard from './HabitCard';
import '../../styles/routines.css';
export default function Habits({ profile }: { profile: Profile }) {
  const addButton = useRef<HTMLButtonElement>(null);
  const focusPending = useRef(false);
  const today = localDate(new Date(useNow()));
  const [editing, setEditing] = useState<{ id?: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  useLayoutEffect(() => {
    if (focusPending.current && !editing && !deleting) {
      addButton.current?.focus();
      focusPending.current = false;
    }
  }, [editing, deleting]);
  const finishEditing = () => {
    focusPending.current = true;
    setEditing(null);
  };
  const finishDeleting = () => {
    focusPending.current = true;
    setDeleting(null);
  };
  const habit = profile.habits.find((item) => item.id === editing?.id);
  const deleteTarget = profile.habits.find((item) => item.id === deleting);
  return (
    <div class="habits-widget">
      <p class="widget-caption">Small steps, at your pace. Check in for the last seven days.</p>
      {!profile.habits.length && !editing && (
        <p class="habit-empty">Make room for something you want to do a little more often.</p>
      )}
      {profile.habits.map((item) => (
        <HabitCard
          key={item.id}
          habit={item}
          today={today}
          onToggle={(date) => {
            if (
              updateProfile(profile.id, (p) => ({
                ...p,
                habits: p.habits.map((h) => (h.id === item.id ? toggleCheckIn(h, date, today) : h)),
              }))
            )
              setStatus(`${item.name}: check-in updated.`);
          }}
          onEdit={() => {
            setEditing({ id: item.id });
            setDeleting(null);
          }}
          onDelete={() => {
            setDeleting(item.id);
            setEditing(null);
          }}
        />
      ))}
      {editing && (editing.id === undefined || habit) && (
        <HabitEditor
          key={editing.id === undefined ? 'create' : `edit:${editing.id}`}
          habit={habit}
          onCancel={finishEditing}
          onSave={(name, days) => {
            const saved = updateProfile(profile.id, (p) => ({
              ...p,
              habits:
                editing.id === undefined
                  ? [...p.habits, { id: newId(), name, days, start: today, completed: [] }]
                  : p.habits.map((h) => (h.id === editing.id ? { ...h, name, days } : h)),
            }));
            if (saved) {
              finishEditing();
              setStatus(`${name} saved.`);
            }
            return saved;
          }}
        />
      )}
      {deleteTarget && (
        <div class="inline-confirm">
          <h4>Delete {deleteTarget.name}?</h4>
          <p>Its schedule and check-in history will be removed from this profile.</p>
          <div class="button-row">
            <button
              class="button small danger"
              onClick={() => {
                if (
                  updateProfile(profile.id, (p) => ({
                    ...p,
                    habits: p.habits.filter((h) => h.id !== deleting),
                  }))
                ) {
                  finishDeleting();
                  setStatus('Habit deleted.');
                }
              }}
            >
              Delete habit and history
            </button>
            <button class="button small" onClick={finishDeleting}>
              Keep habit
            </button>
          </div>
        </div>
      )}
      {!editing && !deleteTarget && (
        <button
          class="button small"
          ref={addButton}
          disabled={profile.habits.length >= 12}
          onClick={() => setEditing({})}
        >
          Add habit
        </button>
      )}
      {profile.habits.length >= 12 && (
        <p class="widget-caption">12 habits in this profile. Remove one to make room.</p>
      )}
      <p class="sr-only" role="status">
        {status}
      </p>
      <details class="routine-help">
        <summary>How progress works</summary>
        <p>
          Progress covers the last seven days. Streaks count scheduled days only; today can still be
          unfinished. History is limited to 366 days and trimmed when you change a check-in.
          Everything stays on this device and is included in backups.
        </p>
      </details>
    </div>
  );
}
