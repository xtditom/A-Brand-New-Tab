import { useState } from 'preact/hooks';
import { defaultProfile, newId, type Profile, type Settings } from '../services/schema';
import { updateProfile, updateSettings } from '../services/store';
import { Field } from './Controls';
import { Icon } from '../components/Icon';
export default function ProfilesPanel({
  settings,
  profile,
}: {
  settings: Settings;
  profile: Profile;
}) {
  const [name, setName] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  return (
    <div class="panel-content">
      <div class="section-heading">
        <h3>A space for every headspace.</h3>
        <p>Separate layouts, shortcuts, and tools for different parts of your day.</p>
      </div>
      <fieldset class="settings-group">
        <legend>Current profile</legend>
        <Field label="Profile name">
          <input
            value={profile.name}
            maxLength={30}
            onInput={(e) => {
              if (e.currentTarget.value.trim())
                updateProfile(profile.id, (p) => ({ ...p, name: e.currentTarget.value }));
            }}
          />
        </Field>
        <p class="hint">Widget data, appearance, shortcuts, and timers belong to this profile.</p>
      </fieldset>
      <ul class="profile-list">
        {settings.profiles.map((p) => (
          <li key={p.id}>
            <button
              class="profile-select"
              aria-pressed={p.id === profile.id}
              onClick={() => updateSettings((s) => ({ ...s, activeProfile: p.id }))}
            >
              <span class="profile-avatar">{p.name.slice(0, 1).toUpperCase()}</span>
              <span>
                {p.name}
                <small>
                  {p.widgets.length} widgets · {p.shortcuts.length} shortcuts
                </small>
              </span>
              {p.id === profile.id && <Icon name="check" size={18} />}
            </button>
            {settings.profiles.length > 1 && (
              <button
                class="icon-button"
                aria-label={`Delete profile ${p.name}`}
                onClick={() => setDeleting(p.id)}
              >
                <Icon name="trash" size={17} />
              </button>
            )}
            {deleting === p.id && (
              <div class="inline-confirm">
                <p>Delete “{p.name}” and its notes, tasks, and events? This cannot be undone.</p>
                <div class="button-row">
                  <button
                    class="button danger small"
                    onClick={() => {
                      updateSettings((s) => ({
                        ...s,
                        profiles: s.profiles.filter((item) => item.id !== p.id),
                        activeProfile:
                          s.activeProfile === p.id
                            ? s.profiles.find((item) => item.id !== p.id)!.id
                            : s.activeProfile,
                      }));
                      setDeleting(null);
                    }}
                  >
                    Delete profile
                  </button>
                  <button class="button small" onClick={() => setDeleting(null)}>
                    Keep profile
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <form
        class="settings-group"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            name.trim() &&
            updateSettings((s) => {
              const p = defaultProfile(name.trim());
              return { ...s, profiles: [...s.profiles, p], activeProfile: p.id };
            })
          )
            setName('');
        }}
      >
        <h4>A fresh space</h4>
        <Field label="New profile name">
          <input
            value={name}
            maxLength={30}
            placeholder="Work, weekend, creative…"
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </Field>
        <div class="button-row">
          <button class="button primary" disabled={!name.trim() || settings.profiles.length >= 8}>
            <Icon name="plus" size={16} />
            Create profile
          </button>
          <button
            class="button"
            type="button"
            disabled={settings.profiles.length >= 8}
            onClick={() =>
              updateSettings((s) => {
                const original = s.profiles.find((p) => p.id === s.activeProfile)!;
                const copy = {
                  ...structuredClone(original),
                  id: newId(),
                  name: `${original.name.slice(0, 23)} copy`,
                };
                return { ...s, activeProfile: copy.id, profiles: [...s.profiles, copy] };
              })
            }
          >
            Duplicate current
          </button>
        </div>
        <p class="hint">Up to 8 local profiles. Duplicates include widget data.</p>
      </form>
    </div>
  );
}
