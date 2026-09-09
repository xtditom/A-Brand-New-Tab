import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Profile, Settings } from '../services/schema';
import { updateProfile, updateSettings } from '../services/store';
import type { SettingsTab } from '../settings/SettingsDrawer';
import { Modal } from './Modal';
import { Icon } from './Icon';
import { catalog } from '../widgets/catalog';

export default function CommandPalette({
  profile,
  settings,
  onClose,
  onSettings,
  onArrange,
}: {
  profile: Profile;
  settings: Settings;
  onClose: () => void;
  onSettings: (tab: SettingsTab) => void;
  onArrange: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const commands = useMemo(
    () => [
      {
        id: 'search',
        title: 'Search the web',
        detail: '/',
        icon: 'search',
        action: () => {
          updateProfile(profile.id, (p) => ({ ...p, search: { ...p.search, visible: true } }));
          onClose();
          setTimeout(() => document.getElementById('main-search')?.focus(), 0);
        },
      },
      {
        id: 'appearance',
        title: 'Customize appearance',
        detail: 'MAKE IT YOURS',
        icon: 'sun',
        action: () => onSettings('appearance'),
      },
      {
        id: 'widgets',
        title: 'Add or remove widgets',
        detail: 'YOUR TOOLS',
        icon: 'grid',
        action: () => onSettings('widgets'),
      },
      {
        id: 'shortcuts',
        title: 'Manage shortcuts',
        detail: 'YOUR PLACES',
        icon: 'link',
        action: () => onSettings('shortcuts'),
      },
      {
        id: 'online',
        title: 'Online connections & permissions',
        detail: 'YOUR CHOICE',
        icon: 'world',
        action: () => onSettings('online'),
      },
      {
        id: 'data',
        title: 'Privacy, backup & restore',
        detail: 'YOUR DATA',
        icon: 'shield',
        action: () => onSettings('data'),
      },
      {
        id: 'theme',
        title: 'Toggle light / dark theme',
        detail: 'APPEARANCE',
        icon: 'moon',
        action: () => {
          updateProfile(profile.id, (p) => ({
            ...p,
            appearance: {
              ...p.appearance,
              theme: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark',
            },
          }));
          onClose();
        },
      },
      ...(profile.widgets.length
        ? [
            {
              id: 'arrange',
              title: 'Arrange & resize widgets',
              detail: 'LAYOUT',
              icon: 'grid',
              action: onArrange,
            },
          ]
        : []),
      ...settings.profiles.map((p) => ({
        id: p.id,
        title: `Switch to ${p.name}`,
        detail: 'PROFILE',
        icon: 'user',
        action: () => {
          updateSettings((s) => ({ ...s, activeProfile: p.id }));
          onClose();
        },
      })),
      ...catalog.map((w) => ({
        id: w.id,
        title: `${profile.widgets.some((item) => item.id === w.id) ? 'Hide' : 'Add'} ${w.name}`,
        detail: 'WIDGET',
        icon: w.icon,
        action: () => {
          updateProfile(profile.id, (p) => ({
            ...p,
            widgets: p.widgets.some((item) => item.id === w.id)
              ? p.widgets.filter((item) => item.id !== w.id)
              : [...p.widgets, { id: w.id, size: 'normal' }],
          }));
          onClose();
        },
      })),
      ...profile.shortcuts.map((s) => ({
        id: `link-${s.id}`,
        title: `Open ${s.name}`,
        detail: 'SHORTCUT',
        icon: 'link',
        action: () => {
          window.location.assign(s.url);
        },
      })),
    ],
    [profile, settings],
  );
  const matches = commands
    .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 12);
  useEffect(() => {
    document.getElementById(`command-${selected}`)?.scrollIntoView({ block: 'nearest' });
  }, [selected, query]);
  return (
    <Modal title="A little shortcut to anything" onClose={onClose}>
      <div class="command-search">
        <Icon name="search" />
        <input
          aria-label="Find a quick action"
          autoFocus
          placeholder="What would you like to do?"
          value={query}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="command-results"
          aria-activedescendant={matches[selected] ? `command-${selected}` : undefined}
          onInput={(e) => {
            setQuery(e.currentTarget.value);
            setSelected(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setSelected((i) =>
                matches.length
                  ? (i + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
                  : 0,
              );
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              matches[selected]?.action();
            }
          }}
        />
        <kbd>esc</kbd>
      </div>
      <ul id="command-results" class="command-results" role="listbox" aria-label="Quick actions">
        {matches.map((command, i) => (
          <li
            key={command.id}
            id={`command-${i}`}
            role="option"
            aria-selected={selected === i}
            onMouseEnter={() => setSelected(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={command.action}
          >
            <div class="command-row">
              <Icon name={command.icon} size={18} />
              <span>{command.title}</span>
              <small>{command.detail}</small>
              {selected === i && <span aria-hidden="true">↵</span>}
            </div>
          </li>
        ))}
      </ul>
      {!matches.length && <p class="command-empty">No matching actions. Try “notes” or “theme”.</p>}
      <div class="command-footer">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> to move <kbd>↵</kbd> to select
        </span>
        <span>Ctrl / ⌘ K</span>
      </div>
    </Modal>
  );
}
