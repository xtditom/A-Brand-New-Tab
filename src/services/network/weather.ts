import { z } from 'zod';
import type { Profile } from '../schema';
import { cached } from './cache';
import { permissionsAPI, assertConnected } from './connections';
import { requestJson } from './transport';
const coordinate = z.number().finite();
const placesSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string().max(100),
        latitude: coordinate.min(-90).max(90),
        longitude: coordinate.min(-180).max(180),
        admin1: z.string().max(100).optional(),
        country: z.string().max(100).optional(),
      }),
    )
    .max(5)
    .optional(),
});
export const weatherSchema = z.object({
  current: z.object({
    temperature_2m: coordinate.min(-100).max(70),
    apparent_temperature: coordinate.min(-130).max(100),
    relative_humidity_2m: coordinate.min(0).max(100),
    weather_code: z.number().int().min(0).max(99),
    wind_speed_10m: coordinate.min(0).max(500),
  }),
  daily: z.object({
    temperature_2m_max: z.array(coordinate.min(-100).max(70)).length(1),
    temperature_2m_min: z.array(coordinate.min(-100).max(70)).length(1),
  }),
});
export type WeatherData = z.infer<typeof weatherSchema>;
export type Location = NonNullable<Profile['weather']['location']>;
export const roundCoordinate = (value: number) => Math.round(value * 100) / 100;
export async function findCities(query: string, signal: AbortSignal): Promise<Location[]> {
  const name = query.trim();
  if (name.length < 2 || name.length > 100)
    throw new Error('Enter a city name between 2 and 100 characters.');
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({ name, count: '5', language: 'en', format: 'json' }).toString();
  const result = placesSchema.parse(await requestJson('weather', url.href, signal));
  return (result.results || []).map((place) => ({
    name: [place.name, place.admin1, place.country].filter(Boolean).join(', ').slice(0, 120),
    latitude: roundCoordinate(place.latitude),
    longitude: roundCoordinate(place.longitude),
  }));
}
export async function getWeather(location: Location, signal: AbortSignal) {
  const latitude = roundCoordinate(location.latitude),
    longitude = roundCoordinate(location.longitude);
  return cached(
    'weather',
    `${latitude},${longitude}`,
    30 * 60000,
    24 * 3600000,
    async () => {
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.search = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current:
          'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
        daily: 'temperature_2m_max,temperature_2m_min',
        forecast_days: '1',
        timezone: 'auto',
      }).toString();
      const result = weatherSchema.safeParse(await requestJson('weather', url.href, signal));
      if (!result.success)
        throw new Error('Weather provider returned incomplete data. Try again later.');
      return result.data;
    },
    signal,
    (value) => {
      const result = weatherSchema.safeParse(value);
      if (!result.success)
        throw new Error('Weather provider returned incomplete data. Try again later.');
      return result.data;
    },
  );
}
export async function locateOnce(): Promise<Location> {
  // Request synchronously from the click; never watch or persist precise coordinates.
  const api = permissionsAPI();
  const granted = api ? await api.request({ permissions: ['geolocation'] }) : true;
  if (!granted) throw new Error('Location permission declined. You can enter a city instead.');
  try {
    await assertConnected('weather');
    const position = await new Promise<GeolocationPosition>((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }),
    );
    await assertConnected('weather');
    return {
      name: 'Approximate location',
      latitude: roundCoordinate(position.coords.latitude),
      longitude: roundCoordinate(position.coords.longitude),
    };
  } catch {
    throw new Error('Could not use your location. Check permission or enter a city.');
  } finally {
    if (api) await api.remove({ permissions: ['geolocation'] });
  }
}
export function condition(code: number) {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Cloudy';
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorms';
}
