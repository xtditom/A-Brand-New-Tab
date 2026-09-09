import { useState } from 'preact/hooks';
import { newId, safeUrl, type Profile, type Shortcut } from '../services/schema';
import { updateProfile } from '../services/store';
import { Icon } from '../components/Icon';
import { Field } from './Controls';
const presets: Record<string, [string, string][]> = {
  Productivity: [
    ['Notion', 'https://www.notion.so/'],
    ['Todoist', 'https://todoist.com/'],
    ['Drive', 'https://drive.google.com/'],
  ],
  'AI tools': [
    ['ChatGPT', 'https://chatgpt.com/'],
    ['Claude', 'https://claude.ai/'],
    ['Perplexity', 'https://www.perplexity.ai/'],
  ],
  Development: [
    ['GitHub', 'https://github.com/'],
    ['MDN', 'https://developer.mozilla.org/'],
    ['Stack Overflow', 'https://stackoverflow.com/'],
  ],
  Social: [
    ['Reddit', 'https://www.reddit.com/'],
    ['YouTube', 'https://www.youtube.com/'],
    ['LinkedIn', 'https://www.linkedin.com/'],
  ],
};
export default function ShortcutsPanel({ profile }: { profile: Profile }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('Productivity');
  const clear = () => {
    setName('');
    setUrl('');
    setEditing(null);
    setError('');
  };
  const move = (id: string, direction: number) =>
    updateProfile(profile.id, (p) => {
      const links = [...p.shortcuts];
      const index = links.findIndex((s) => s.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= links.length) return p;
      [links[index], links[target]] = [links[target], links[index]];
      return { ...p, shortcuts: links };
    });
  return (
    <div class="panel-content">
      <div class="section-heading">
        <h3>Your everyday places.</h3>
        <p>A shortcut to whatever comes next.</p>
      </div>
      <form
        class="settings-group shortcut-form"
        onSubmit={(e) => {
          e.preventDefault();
          const normalized = safeUrl(
            /^[a-z][a-z\d+.-]*:/i.test(url.trim()) ? url.trim() : `https://${url.trim()}`,
          );
          if (!normalized || !name.trim()) {
            setError('Enter a name and a valid HTTP or HTTPS URL, without a username or password.');
            return;
          }
          const item: Shortcut = {
            id: editing || newId(),
            name: name.trim(),
            url: normalized,
            color: profile.appearance.accent,
          };
          if (
            updateProfile(profile.id, (p) => ({
              ...p,
              shortcuts: editing
                ? p.shortcuts.map((s) =>
                    s.id === editing ? { ...s, name: item.name, url: item.url } : s,
                  )
                : [...p.shortcuts, item],
            }))
          )
            clear();
        }}
      >
        <h4>{editing ? 'Edit shortcut' : 'Add a shortcut'}</h4>
        <Field label="Name">
          <input
            value={name}
            maxLength={30}
            placeholder="My favorite place"
            required
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </Field>
        <Field label="Website URL">
          <input
            value={url}
            maxLength={2048}
            placeholder="example.com"
            required
            onInput={(e) => setUrl(e.currentTarget.value)}
          />
        </Field>
        {error && (
          <p class="field-error" role="alert">
            {error}
          </p>
        )}
        <div class="button-row">
          <button class="button primary" disabled={!editing && profile.shortcuts.length >= 40}>
            {editing ? 'Save shortcut' : 'Add shortcut'}
            <Icon name="plus" size={16} />
          </button>
          {editing && (
            <button type="button" class="button" onClick={clear}>
              Cancel
            </button>
          )}
        </div>
      </form>
      <fieldset class="settings-group">
        <legend>
          Your shortcuts <span class="count-badge">{profile.shortcuts.length} / 40</span>
        </legend>
        <ul class="shortcut-manager">
          {profile.shortcuts.map((s, index) => (
            <li key={s.id}>
              <span class="small-initial" style={{ color: s.color }}>
                {s.name.slice(0, 1)}
              </span>
              <div class="shortcut-info">
                <strong>{s.name}</strong>
                <small>{new URL(s.url).hostname}</small>
              </div>
              <div class="shortcut-actions">
                <button
                  class="icon-button"
                  aria-label={`Move ${s.name} up`}
                  disabled={index === 0}
                  onClick={() => move(s.id, -1)}
                >
                  <Icon name="up" size={14} />
                </button>
                <button
                  class="icon-button"
                  aria-label={`Move ${s.name} down`}
                  disabled={index === profile.shortcuts.length - 1}
                  onClick={() => move(s.id, 1)}
                >
                  <Icon name="down" size={14} />
                </button>
                <button
                  class="icon-button"
                  aria-label={`Edit ${s.name}`}
                  onClick={() => {
                    setEditing(s.id);
                    setName(s.name);
                    setUrl(s.url);
                  }}
                >
                  <Icon name="edit" size={15} />
                </button>
                <button
                  class="icon-button"
                  aria-label={`Delete ${s.name}`}
                  onClick={() => {
                    updateProfile(profile.id, (p) => ({
                      ...p,
                      shortcuts: p.shortcuts.filter((link) => link.id !== s.id),
                    }));
                    if (editing === s.id) clear();
                  }}
                >
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
        {!profile.shortcuts.length && <p class="hint">Add your first shortcut above.</p>}
      </fieldset>
      <fieldset class="settings-group">
        <legend>A few ideas</legend>
        <Field label="Preset category">
          <select value={category} onChange={(e) => setCategory(e.currentTarget.value)}>
            {Object.keys(presets).map((c) => (
              <option value={c} key={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <div class="preset-links">
          {presets[category].map(([name, url]) => (
            <button
              class="button small"
              key={url}
              disabled={
                profile.shortcuts.length >= 40 || profile.shortcuts.some((s) => s.url === url)
              }
              onClick={() =>
                updateProfile(profile.id, (p) => ({
                  ...p,
                  shortcuts: [
                    ...p.shortcuts,
                    { id: newId(), name, url, color: p.appearance.accent },
                  ],
                }))
              }
            >
              <Icon name="plus" size={14} />
              {name}
            </button>
          ))}
        </div>
        <p class="hint">Just links. No connection is made until you open one.</p>
      </fieldset>
    </div>
  );
}
