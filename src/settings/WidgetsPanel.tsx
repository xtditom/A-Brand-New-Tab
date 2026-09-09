import type { Profile } from '../services/schema';
import { defaultProfile } from '../services/schema';
import { updateProfile } from '../services/store';
import { catalog } from '../widgets/catalog';
import { Icon } from '../components/Icon';
import { Field, Toggle } from './Controls';

export default function WidgetsPanel({
  profile,
  onArrange,
}: {
  profile: Profile;
  onArrange: () => void;
}) {
  const update = (change: (p: Profile) => Profile) => updateProfile(profile.id, change);
  return (
    <div class="panel-content">
      <div class="section-heading">
        <h3>Less, until you need more.</h3>
        <p>Only the tools you want. Nothing you don’t.</p>
      </div>
      <fieldset class="settings-group">
        <legend>The essentials</legend>
        <Toggle
          label="Clock"
          checked={profile.clock.visible}
          onChange={(visible) => update((p) => ({ ...p, clock: { ...p.clock, visible } }))}
        />
        {profile.clock.visible && (
          <>
            <div class="field-grid">
              <Field label="Clock style">
                <select
                  value={profile.clock.style}
                  onChange={(e) =>
                    update((p) => ({
                      ...p,
                      clock: {
                        ...p.clock,
                        style: e.currentTarget.value as Profile['clock']['style'],
                      },
                    }))
                  }
                >
                  <option value="digital">Digital</option>
                  <option value="analog">Analog</option>
                </select>
              </Field>
              <Field label="Time format">
                <select
                  value={profile.clock.hour12 ? '12' : '24'}
                  onChange={(e) =>
                    update((p) => ({
                      ...p,
                      clock: { ...p.clock, hour12: e.currentTarget.value === '12' },
                    }))
                  }
                >
                  <option value="24">24 hour</option>
                  <option value="12">12 hour</option>
                </select>
              </Field>
            </div>
            <Toggle
              label="Show seconds"
              checked={profile.clock.seconds}
              onChange={(seconds) => update((p) => ({ ...p, clock: { ...p.clock, seconds } }))}
            />
          </>
        )}
        <Toggle
          label="Date"
          checked={profile.clock.date}
          onChange={(date) => update((p) => ({ ...p, clock: { ...p.clock, date } }))}
        />
        <Toggle
          label="Greeting"
          checked={profile.greeting.visible}
          onChange={(visible) => update((p) => ({ ...p, greeting: { ...p.greeting, visible } }))}
        />
        {profile.greeting.visible && (
          <>
            <Field label="Your first name">
              <input
                placeholder="What should we call you?"
                maxLength={40}
                value={profile.greeting.name}
                onInput={(e) =>
                  update((p) => ({
                    ...p,
                    greeting: { ...p.greeting, name: e.currentTarget.value },
                  }))
                }
              />
            </Field>
            <Field label="Custom greeting" hint="Leave blank for a greeting that follows the day.">
              <input
                placeholder="Make today a good day."
                maxLength={120}
                value={profile.greeting.message}
                onInput={(e) =>
                  update((p) => ({
                    ...p,
                    greeting: { ...p.greeting, message: e.currentTarget.value },
                  }))
                }
              />
            </Field>
          </>
        )}
        <Toggle
          label="Search"
          checked={profile.search.visible}
          onChange={(visible) => update((p) => ({ ...p, search: { ...p.search, visible } }))}
        />
        <Toggle
          label="Open searches in a new tab"
          checked={profile.search.newTab}
          onChange={(newTab) => update((p) => ({ ...p, search: { ...p.search, newTab } }))}
        />
        <Toggle
          label="Shortcuts"
          checked={profile.shortcutsVisible}
          onChange={(shortcutsVisible) => update((p) => ({ ...p, shortcutsVisible }))}
        />
        <button
          class="text-button"
          onClick={() =>
            update((p) => {
              const d = defaultProfile();
              return {
                ...p,
                clock: d.clock,
                greeting: d.greeting,
                search: d.search,
                shortcutsVisible: true,
              };
            })
          }
        >
          Reset essentials
        </button>
      </fieldset>
      <fieldset class="settings-group">
        <legend>
          A little more possibility <span class="count-badge">{profile.widgets.length} active</span>
        </legend>
        <div class="widget-catalog">
          {catalog.map((widget) => (
            <div class="catalog-row" key={widget.id}>
              <span class="catalog-icon">
                <Icon name={widget.icon} size={21} />
              </span>
              <Toggle
                label={widget.name}
                description={widget.description}
                checked={profile.widgets.some((w) => w.id === widget.id)}
                onChange={(enabled) =>
                  update((p) => ({
                    ...p,
                    widgets: enabled
                      ? [
                          ...p.widgets.filter((w) => w.id !== widget.id),
                          { id: widget.id, size: 'normal' },
                        ]
                      : p.widgets.filter((w) => w.id !== widget.id),
                  }))
                }
              />
            </div>
          ))}
        </div>
      </fieldset>
      <p class="hint">
        <Icon name="shield" size={15} />
        Local widgets work offline; weather needs optional setup. Hiding one keeps its data.
      </p>
      <button class="button full-width" disabled={!profile.widgets.length} onClick={onArrange}>
        <Icon name="grid" size={17} />
        Arrange & resize widgets
      </button>
    </div>
  );
}
