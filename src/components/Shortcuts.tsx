import type { Profile } from '../services/schema';
import { Icon } from './Icon';

export function Shortcuts({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  return (
    <nav class="shortcuts" aria-label="Your shortcuts">
      {profile.shortcuts.map((s) => (
        <a class="shortcut" href={s.url} key={s.id} rel="noreferrer" title={s.url}>
          <span class="shortcut-tile" style={{ '--shortcut-color': s.color }}>
            {['mail', 'calendar', 'github', 'figma'].includes(s.id) ? (
              <Icon name={s.id} size={23} />
            ) : (
              <span class="shortcut-initial">{s.name.slice(0, 2).toUpperCase()}</span>
            )}
          </span>
          <span class="shortcut-label">{s.name}</span>
        </a>
      ))}
      <button class="shortcut add-shortcut" onClick={onEdit} aria-label="Add or edit shortcuts">
        <span class="shortcut-tile">
          <Icon name="plus" />
        </span>
        <span class="shortcut-label">Add new</span>
      </button>
    </nav>
  );
}
