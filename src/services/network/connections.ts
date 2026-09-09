import { useEffect, useState } from 'preact/hooks';

export const providers = {
  weather: { name: 'Weather', hosts: ['api.open-meteo.com', 'geocoding-api.open-meteo.com'] },
  suggestions: { name: 'Wikipedia suggestions', hosts: ['en.wikipedia.org'] },
  wallpaper: {
    name: 'Commons wallpapers',
    hosts: ['commons.wikimedia.org', 'upload.wikimedia.org', 'thumb.wikimedia.org'],
  },
} as const;
export type Connection = keyof typeof providers;
export const CONNECTION_KEY = 'still.connections.v1';
type Grants = Record<Connection, boolean>;
type Permission = { origins?: string[]; permissions?: string[] };
type PermissionsAPI = {
  request: (value: Permission) => Promise<boolean>;
  contains: (value: Permission) => Promise<boolean>;
  remove: (value: Permission) => Promise<boolean>;
  onRemoved: { addListener: (listener: (value: Permission) => void) => void };
};
export function permissionsAPI(): PermissionsAPI | undefined {
  return (globalThis as typeof globalThis & { chrome?: { permissions?: PermissionsAPI } }).chrome
    ?.permissions;
}
const disabled = (): Grants => ({ weather: false, suggestions: false, wallpaper: false });
export function readConnections(): Grants {
  try {
    const raw = JSON.parse(localStorage.getItem(CONNECTION_KEY) || '{}');
    return {
      weather: raw.weather === true,
      suggestions: raw.suggestions === true,
      wallpaper: raw.wallpaper === true,
    };
  } catch {
    return disabled();
  }
}
const listeners = new Set<() => void>();
const controllers = new Map<Connection, Set<AbortController>>();
export const originsFor = (feature: Connection) =>
  providers[feature].hosts.map((host) => `https://${host}/*`);
function emit() {
  const grants = readConnections();
  for (const [feature, set] of controllers)
    if (!grants[feature]) for (const controller of set) controller.abort();
  listeners.forEach((fn) => fn());
}
export function trackRequest(feature: Connection, controller: AbortController) {
  if (!controllers.has(feature)) controllers.set(feature, new Set());
  controllers.get(feature)!.add(controller);
  return () => controllers.get(feature)!.delete(controller);
}
export async function assertConnected(feature: Connection) {
  if (!readConnections()[feature])
    throw new Error('This connection is off. Enable it in Online settings.');
  const api = permissionsAPI();
  if (api && !(await api.contains({ origins: originsFor(feature) })))
    throw new Error(
      'Browser permission was removed. Enable this connection again in Online settings.',
    );
  if (!readConnections()[feature]) throw new Error('Connection disabled.');
}
// Called directly from a click handler: Chrome requires a live user gesture.
export async function enableConnection(feature: Connection) {
  const before = localStorage.getItem(CONNECTION_KEY);
  const api = permissionsAPI();
  const granted = api ? await api.request({ origins: originsFor(feature) }) : true;
  if (!granted) throw new Error('Permission declined. This connection remains off.');
  if (localStorage.getItem(CONNECTION_KEY) !== before) {
    if (api && !readConnections()[feature]) await api.remove({ origins: originsFor(feature) });
    throw new Error(
      'Connection settings changed while permission was pending. Please enable again.',
    );
  }
  try {
    localStorage.setItem(
      CONNECTION_KEY,
      JSON.stringify({ ...readConnections(), [feature]: true, revision: crypto.randomUUID() }),
    );
  } catch {
    if (api) await api.remove({ origins: originsFor(feature) });
    throw new Error('Could not save consent. Connection remains off.');
  }
  emit();
}
async function removePermission(permission: Permission) {
  const api = permissionsAPI();
  if (!api) return;
  await api.remove(permission);
  const checks = [
    ...(permission.origins || []).map((origin) => ({ origins: [origin] })),
    ...(permission.permissions || []).map((name) => ({ permissions: [name] })),
  ];
  if ((await Promise.all(checks.map((check) => api.contains(check)))).some(Boolean))
    throw new Error(
      'Connection is off, but browser access could not be removed. Check Chrome extension permissions.',
    );
}
async function clearConnectionData(features: Connection[], permission: Permission) {
  const results = await Promise.allSettled([
    removePermission(permission),
    (async () => {
      const { clearFeatureCache } = await import('./cache');
      await Promise.all(features.map(clearFeatureCache));
    })(),
  ]);
  const failure = results.find((result) => result.status === 'rejected');
  if (failure?.status === 'rejected') throw failure.reason;
}
export async function disableConnection(feature: Connection) {
  localStorage.setItem(
    CONNECTION_KEY,
    JSON.stringify({ ...readConnections(), [feature]: false, revision: crypto.randomUUID() }),
  );
  emit();
  await clearConnectionData([feature], { origins: originsFor(feature) });
}
export async function resetConnections() {
  localStorage.setItem(
    CONNECTION_KEY,
    JSON.stringify({ ...disabled(), revision: crypto.randomUUID() }),
  );
  emit();
  const features = Object.keys(providers) as Connection[];
  await clearConnectionData(features, {
    origins: features.flatMap(originsFor),
    permissions: ['geolocation'],
  });
}
async function reconcilePermissions() {
  for (const feature of Object.keys(providers) as Connection[]) {
    if (
      readConnections()[feature] &&
      !(await permissionsAPI()!.contains({ origins: originsFor(feature) }))
    )
      await disableConnection(feature);
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === CONNECTION_KEY || event.key === null) emit();
  });
  if (permissionsAPI()) void reconcilePermissions().catch(() => emit());
  permissionsAPI()?.onRemoved.addListener((removed) => {
    if (!removed.origins?.length) return;
    // Only the revoked provider is interrupted; unrelated connections keep working.
    for (const [feature, set] of controllers)
      if (removed.origins.some((origin) => originsFor(feature).includes(origin)))
        for (const controller of set) controller.abort();
    void reconcilePermissions().catch(() => emit());
  });
}
export function useConnections() {
  const [value, setValue] = useState(readConnections);
  useEffect(() => {
    const listener = () => setValue(readConnections());
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return value;
}
