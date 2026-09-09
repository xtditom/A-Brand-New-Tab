import { useEffect, useRef, useState } from 'preact/hooks';
import type { Profile } from '../../services/schema';
import { updateProfile } from '../../services/store';
import { findCities, locateOnce, type Location } from '../../services/network/weather';
import { clearFeatureCache } from '../../services/network/cache';
export default function WeatherSetup({ profile }: { profile: Profile }) {
  const [city, setCity] = useState('');
  const [results, setResults] = useState<Location[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const controller = useRef<AbortController>();
  useEffect(() => {
    controller.current = new AbortController();
    return () => controller.current?.abort();
  }, []);
  const select = (location: Location) => {
    if (controller.current?.signal.aborted) return;
    if (
      updateProfile(profile.id, (p) => ({
        ...p,
        weather: { ...p.weather, location },
        widgets: p.widgets.some((w) => w.id === 'weather')
          ? p.widgets
          : [...p.widgets, { id: 'weather', size: 'normal' }],
      }))
    ) {
      setResults([]);
      setStatus(`Weather set to ${location.name}.`);
    }
  };
  return (
    <div class="online-setup">
      {profile.weather.location && (
        <p class="hint">Current location: {profile.weather.location.name}</p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          setResults([]);
          setStatus('');
          void findCities(city, controller.current!.signal)
            .then((places) => {
              if (controller.current?.signal.aborted) return;
              setResults(places);
              if (!places.length) setStatus('No cities found. Try a nearby city.');
            })
            .catch((error) => {
              if (!controller.current?.signal.aborted)
                setStatus(error instanceof Error ? error.message : 'City lookup failed.');
            })
            .finally(() => setBusy(false));
        }}
      >
        <label class="field">
          City
          <input
            value={city}
            maxLength={100}
            minLength={2}
            required
            placeholder="e.g. Lisbon"
            onInput={(event) => setCity(event.currentTarget.value)}
          />
        </label>
        <button class="button small" disabled={busy} type="submit">
          Find city
        </button>
      </form>
      {results.length > 0 && (
        <ul class="city-results" aria-label="Matching cities">
          {results.map((place) => (
            <li key={`${place.latitude},${place.longitude}`}>
              <button class="button small" onClick={() => select(place)}>
                {place.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p class="hint">
        City lookup sends only the submitted city name. No location permission needed. Location
        names:{' '}
        <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
          GeoNames
        </a>
        .
      </p>
      <button
        class="button small"
        disabled={busy}
        onClick={() => {
          const pending = locateOnce();
          setBusy(true);
          setStatus('');
          void pending
            .then(select)
            .catch((error) => {
              if (!controller.current?.signal.aborted)
                setStatus(error instanceof Error ? error.message : 'Location unavailable.');
            })
            .finally(() => setBusy(false));
        }}
      >
        Use approximate location once
      </button>
      <p class="hint">
        Your browser may use an external location service. Still rounds coordinates to two decimal
        places before saving or sending them to Open-Meteo. Accuracy varies; this is not anonymity.
        Browser extension location access is released after this one reading.
      </p>
      <label class="field">
        Temperature units
        <select
          value={profile.weather.units}
          onChange={(event) =>
            updateProfile(profile.id, (p) => ({
              ...p,
              weather: {
                ...p.weather,
                units: event.currentTarget.value as Profile['weather']['units'],
              },
            }))
          }
        >
          <option value="celsius">Celsius</option>
          <option value="fahrenheit">Fahrenheit</option>
        </select>
      </label>
      {profile.weather.location && (
        <button
          class="text-button"
          disabled={busy}
          onClick={() => {
            if (
              updateProfile(profile.id, (p) => ({
                ...p,
                weather: { ...p.weather, location: null },
              }))
            )
              void clearFeatureCache('weather')
                .then(() => setStatus('Location removed and weather cache cleared.'))
                .catch(() =>
                  setStatus('Location removed. Cache could not be cleared; try disabling weather.'),
                );
          }}
        >
          Remove saved location
        </button>
      )}
      <p class="hint" role="status">
        {busy ? 'Waiting for your location…' : status}
      </p>
    </div>
  );
}
