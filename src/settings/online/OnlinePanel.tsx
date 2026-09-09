import { changeWallpaperRotation, landscapes } from '../../services/network/wallpaper';
import { useState } from 'preact/hooks';
import type { Profile } from '../../services/schema';
import { updateProfile } from '../../services/store';
import {
  useConnections,
  enableConnection,
  disableConnection,
  type Connection,
} from '../../services/network/connections';
import WeatherSetup from './WeatherSetup';
const cards: {
  id: Connection;
  title: string;
  description: string;
  detail: string;
  privacy: string;
  privacyLabel: string;
}[] = [
  {
    id: 'weather',
    title: 'Weather',
    description: 'A forecast for your city, powered by Open-Meteo.',
    detail:
      'Sends a submitted city name for lookup, or rounded coordinates for a forecast. Open-Meteo receives your IP address. Forecasts cache for 30 minutes; saved forecasts can be shown for up to 24 hours offline. No requests when the weather widget is hidden.',
    privacy: 'https://open-meteo.com/en/terms',
    privacyLabel: 'Open-Meteo terms & privacy',
  },
  {
    id: 'suggestions',
    title: 'Wikipedia suggestions',
    description: 'Topic ideas while you type, for any search engine.',
    detail:
      'Sends eligible search text to English Wikipedia after a 400 ms pause. Wikimedia receives your text and IP address. This is topic completion; selecting a topic searches with your chosen engine. URLs and email-like text are skipped, but other sensitive text may be sent. Suggestions are cached briefly in memory and never saved to disk.',
    privacy: 'https://foundation.wikimedia.org/wiki/Policy:Privacy_policy',
    privacyLabel: 'Wikimedia privacy policy',
  },
  {
    id: 'wallpaper',
    title: 'Commons wallpapers',
    description: 'Three curated landscapes. A little change of scenery.',
    detail:
      'Requests image metadata and photos from Wikimedia Commons and its image hosts. Wikimedia receives your IP address and the requested image. No location or search text is sent. Up to three resized photos are cached on this device, with source, author, and license credits. Downloads may be up to 5 MB each. Photo cache refreshes after 7 days, with saved images available for up to 30 days offline. Rotation runs only while New Tab is visible.',
    privacy: 'https://foundation.wikimedia.org/wiki/Policy:Privacy_policy',
    privacyLabel: 'Wikimedia privacy policy',
  },
];
export default function OnlinePanel({ profile }: { profile: Profile }) {
  const grants = useConnections();
  const [busy, setBusy] = useState<Connection | null>(null);
  const [status, setStatus] = useState('');
  return (
    <div class="panel-content">
      <div class="section-heading">
        <h3>Connect on your terms.</h3>
        <p>
          Everything here is optional and off by default. Consent applies to this device across
          profiles. No accounts, analytics, or browsing history access.
        </p>
      </div>
      {cards.map((card) => (
        <fieldset class="settings-group connection-card" key={card.id}>
          <legend>
            {card.title}
            <span class="count-badge">{grants[card.id] ? 'ENABLED' : 'OFF'}</span>
          </legend>
          <p class="connection-description">{card.description}</p>
          <p class="hint">{card.detail}</p>
          {card.id === 'weather' && (
            <p class="hint">
              The free Open-Meteo service is for noncommercial use and has no uptime guarantee.{' '}
              <a href="https://open-meteo.com/en/pricing" target="_blank" rel="noreferrer">
                Service limits & commercial use
              </a>
              .
            </p>
          )}
          <p class="hint">
            <a href={card.privacy} target="_blank" rel="noreferrer">
              {card.privacyLabel}
            </a>
          </p>
          <div class="button-row">
            <button
              class={`button small ${grants[card.id] ? '' : 'primary'}`}
              disabled={busy !== null}
              onClick={() => {
                // Invoke before awaiting anything to preserve Chrome's permission gesture.
                const pending = grants[card.id]
                  ? disableConnection(card.id)
                  : enableConnection(card.id);
                setBusy(card.id);
                setStatus('');
                void pending
                  .then(() =>
                    setStatus(
                      `${card.title} ${grants[card.id] ? 'disabled. Permission and cache removed.' : 'enabled.'}`,
                    ),
                  )
                  .catch((error) =>
                    setStatus(
                      error instanceof Error ? error.message : 'Connection could not be changed.',
                    ),
                  )
                  .finally(() => setBusy(null));
              }}
            >
              {grants[card.id]
                ? `Disable ${card.title.toLowerCase()}`
                : `Enable ${card.title.toLowerCase()}`}
            </button>
          </div>
          {grants[card.id] && card.id === 'weather' && <WeatherSetup profile={profile} />}
          {grants[card.id] && card.id === 'wallpaper' && (
            <div class="online-setup">
              <button
                class="button small"
                onClick={() =>
                  updateProfile(profile.id, (p) => ({
                    ...p,
                    appearance: { ...p.appearance, background: 'online' },
                  }))
                }
                disabled={profile.appearance.background === 'online'}
              >
                {profile.appearance.background === 'online'
                  ? 'Wallpaper active in this profile'
                  : 'Use online wallpaper'}
              </button>
              <label class="field">
                Wallpaper rotation
                <select
                  value={profile.appearance.wallpaper.rotation}
                  onChange={(event) =>
                    updateProfile(profile.id, (p) => ({
                      ...p,
                      appearance: {
                        ...p.appearance,
                        wallpaper: changeWallpaperRotation(
                          p.appearance.wallpaper,
                          event.currentTarget
                            .value as Profile['appearance']['wallpaper']['rotation'],
                        ),
                      },
                    }))
                  }
                >
                  <option value="off">Keep this landscape</option>
                  <option value="daily">Daily</option>
                  <option value="hourly">Hourly</option>
                </select>
              </label>
              <button
                class="button small"
                onClick={() =>
                  updateProfile(profile.id, (p) => ({
                    ...p,
                    appearance: {
                      ...p.appearance,
                      wallpaper: {
                        ...p.appearance.wallpaper,
                        index: (p.appearance.wallpaper.index + 1) % landscapes.length,
                      },
                    },
                  }))
                }
              >
                Next landscape
              </button>
              <p class="hint">
                Change to a local background in Appearance at any time. Online photos are not
                included in backups.
              </p>
            </div>
          )}
        </fieldset>
      ))}
      <p class="hint" role="status">
        {busy ? 'Updating connection…' : status}
      </p>
      <p class="hint">
        Disabling a connection cancels active requests, removes its browser permissions and clears
        its cache. Data already received by a provider cannot be recalled. Restoring a backup or
        resetting all data turns every connection off.
      </p>
    </div>
  );
}
