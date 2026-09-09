import { useState } from 'preact/hooks';
import type { Profile } from '../services/schema';
import { newId } from '../services/schema';
import { updateProfile } from '../services/store';
import { Icon } from '../components/Icon';

export function Tasks({ profile }: { profile: Profile }) {
  const [draft, setDraft] = useState('');
  const completed = profile.tasks.filter((t) => t.done).length;
  return (
    <div class="tasks-widget">
      <p class="widget-caption">
        {profile.tasks.length
          ? `${completed} of ${profile.tasks.length} complete`
          : 'Big things begin with small steps.'}
      </p>
      <ul class="task-list">
        {profile.tasks.map((task) => (
          <li key={task.id}>
            <label class={task.done ? 'completed' : ''}>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() =>
                  updateProfile(profile.id, (p) => ({
                    ...p,
                    tasks: p.tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
                  }))
                }
              />
              <span>{task.text}</span>
            </label>
            <button
              class="icon-button subtle"
              aria-label={`Delete task: ${task.text}`}
              onClick={() =>
                updateProfile(profile.id, (p) => ({
                  ...p,
                  tasks: p.tasks.filter((t) => t.id !== task.id),
                }))
              }
            >
              <Icon name="close" size={16} />
            </button>
          </li>
        ))}
      </ul>
      <form
        class="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            draft.trim() &&
            updateProfile(profile.id, (p) => ({
              ...p,
              tasks: [...p.tasks, { id: newId(), text: draft.trim(), done: false }],
            }))
          )
            setDraft('');
        }}
      >
        <input
          aria-label="New task"
          placeholder={
            profile.tasks.length >= 100 ? '100 task limit reached' : 'Add a little to-do…'
          }
          maxLength={240}
          value={draft}
          disabled={profile.tasks.length >= 100}
          onInput={(e) => setDraft(e.currentTarget.value)}
        />
        <button
          class="icon-button"
          aria-label="Add task"
          disabled={!draft.trim() || profile.tasks.length >= 100}
        >
          <Icon name="plus" size={18} />
        </button>
      </form>
    </div>
  );
}
export function Notes({ profile }: { profile: Profile }) {
  return (
    <>
      <textarea
        class="notes-area"
        aria-label="Quick notes"
        placeholder="An idea, a reminder, a thought worth keeping…"
        maxLength={20000}
        value={profile.notes}
        onInput={(e) => updateProfile(profile.id, (p) => ({ ...p, notes: e.currentTarget.value }))}
      />
      <p class="widget-caption note-footer">
        Saved on this device <span>{profile.notes.length.toLocaleString()} / 20,000</span>
      </p>
    </>
  );
}
export function Focus({ profile }: { profile: Profile }) {
  return (
    <div class="focus-widget">
      <p class="widget-caption">What’s your one thing today?</p>
      <input
        class={`focus-input ${profile.focus.done ? 'completed' : ''}`}
        aria-label="Daily focus"
        maxLength={200}
        placeholder="Make time for what matters."
        value={profile.focus.text}
        onInput={(e) =>
          updateProfile(profile.id, (p) => ({
            ...p,
            focus: { text: e.currentTarget.value, done: false },
          }))
        }
      />
      <button
        class={`button small ${profile.focus.done ? 'primary' : ''}`}
        disabled={!profile.focus.text.trim()}
        onClick={() =>
          updateProfile(profile.id, (p) => ({ ...p, focus: { ...p.focus, done: !p.focus.done } }))
        }
      >
        <Icon name="check" size={16} />
        {profile.focus.done ? 'You did it. Nicely done.' : 'Mark complete'}
      </button>
    </div>
  );
}
