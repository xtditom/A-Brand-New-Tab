import { useEffect, useState } from 'preact/hooks';
import type { Profile } from '../services/schema';
import { useConnections } from '../services/network/connections';
import { getWeather, condition, weatherSchema } from '../services/network/weather';
import { useNow, usePageVisible } from '../services/time';
export default function Weather({
  profile,
  onSettings,
}: {
  profile: Profile;
  onSettings: () => void;
}) {
  const { weather: enabled } = useConnections();
  const { location, units } = profile.weather;
  const [result, setResult] = useState<Awaited<ReturnType<typeof getWeather>>>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const visible = usePageVisible();
  const period = Math.floor(useNow(60000) / (30 * 60000));
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setResult(undefined);
    if (enabled && location && visible)
      void getWeather(location, controller.signal)
        .then((value) => {
          weatherSchema.parse(value.data);
          if (!controller.signal.aborted) setResult(value);
        })
        .catch((e) => {
          if (!controller.signal.aborted)
            setError(e instanceof Error ? e.message : 'Weather is unavailable.');
        });
    return () => controller.abort();
  }, [enabled, location?.latitude, location?.longitude, period, retry, visible]);
  const temperature = (value: number) =>
    `${Math.round(units === 'fahrenheit' ? (value * 9) / 5 + 32 : value)}°`;
  const data = result?.data;
  return (
    <div class="weather-widget">
      {!enabled || !location ? (
        <>
          <p class="widget-caption">
            A little context for the day ahead. Weather uses Open-Meteo only after you enable it.
          </p>
          <button class="button" onClick={onSettings}>
            Set up weather
          </button>
        </>
      ) : (
        <>
          <p class="widget-caption">{location.name}</p>
          {data && (
            <>
              <div class="weather-temperature">
                {temperature(data.current.temperature_2m)}
                <small>{units === 'celsius' ? 'C' : 'F'}</small>
              </div>
              <p>{condition(data.current.weather_code)}</p>
              <p class="widget-caption">
                Feels like {temperature(data.current.apparent_temperature)} · H{' '}
                {temperature(data.daily.temperature_2m_max[0])} / L{' '}
                {temperature(data.daily.temperature_2m_min[0])}
              </p>
              <p class="widget-caption">
                Humidity {data.current.relative_humidity_2m}% · Wind{' '}
                {Math.round(data.current.wind_speed_10m)} km/h
              </p>
              <p class="widget-caption">
                {result.stale ? 'Offline or provider unavailable · saved ' : 'Updated '}
                {new Date(result.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </>
          )}
          {!data && !error && (
            <p role="status" class="widget-caption">
              Checking the sky…
            </p>
          )}
          {error && (
            <>
              <p role="status" class="widget-caption">
                {error}
              </p>
              <button class="button small" onClick={() => setRetry((v) => v + 1)}>
                Try weather again
              </button>
            </>
          )}
          <button class="button small" onClick={onSettings}>
            Weather settings
          </button>
        </>
      )}
      <p class="provider-credit">
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Weather: Open-Meteo
        </a>{' '}
        ·{' '}
        <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
          GeoNames
        </a>{' '}
        ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
      </p>
    </div>
  );
}
