import { useState } from 'preact/hooks';
import type { Profile } from '../services/schema';
import { updateProfile } from '../services/store';
import { useNow } from '../services/time';
import { Icon } from '../components/Icon';
const zones = [
  'America/Los_Angeles',
  'America/New_York',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Africa/Lagos',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Pacific/Auckland',
];
export function WorldClocks({ profile }: { profile: Profile }) {
  const now = new Date(useNow());
  const [zone, setZone] = useState(zones[0]);
  const [error, setError] = useState('');
  return (
    <div>
      <ul class="world-list">
        {profile.zones.map((zone, i) => (
          <li key={`${zone}${i}`}>
            <div>
              <strong>{zone.split('/').pop()!.replaceAll('_', ' ')}</strong>
              <span class="widget-caption">
                {now.toLocaleDateString(undefined, {
                  timeZone: zone,
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
            <time>
              {now.toLocaleTimeString(undefined, {
                timeZone: zone,
                hour: '2-digit',
                minute: '2-digit',
                hour12: profile.clock.hour12,
              })}
            </time>
            <button
              class="icon-button subtle"
              aria-label={`Remove ${zone}`}
              onClick={() =>
                updateProfile(profile.id, (p) => ({
                  ...p,
                  zones: p.zones.filter((_, index) => i !== index),
                }))
              }
            >
              <Icon name="close" size={14} />
            </button>
          </li>
        ))}
      </ul>
      {profile.zones.length < 6 && (
        <form
          class="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              new Intl.DateTimeFormat('en', { timeZone: zone });
              if (profile.zones.includes(zone)) throw new Error();
              updateProfile(profile.id, (p) => ({ ...p, zones: [...p.zones, zone] }));
              setError('');
            } catch {
              setError('Choose a valid, new IANA time zone.');
            }
          }}
        >
          <input
            aria-label="Add time zone"
            list="time-zones"
            value={zone}
            maxLength={80}
            onInput={(e) => setZone(e.currentTarget.value)}
          />
          <datalist id="time-zones">
            {zones.map((z) => (
              <option key={z} value={z} />
            ))}
          </datalist>
          <button class="icon-button" aria-label="Add world clock">
            <Icon name="plus" size={16} />
          </button>
        </form>
      )}
      {error && (
        <p class="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
const thoughts = [
  'You don’t have to do everything. Just the next meaningful thing.',
  'Leave a little room for something unexpected.',
  'A slower moment can be the start of a better day.',
  'Small steps count. Especially the ones no one sees.',
  'Attention is a gift. Choose where you place it.',
  'There is no perfect beginning. There is only beginning.',
  'Let the useful things be simple.',
];
export function Quote() {
  const now = new Date(useNow());
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  return (
    <div class="quote-widget">
      <blockquote>“{thoughts[day % thoughts.length]}”</blockquote>
      <span class="eyebrow">A NOTE FROM STILL</span>
    </div>
  );
}
