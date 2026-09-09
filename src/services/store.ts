import { useEffect, useState } from 'preact/hooks';
import {
  defaultSettings,
  settingsSchema,
  persistedSettingsSchema,
  type Profile,
  type Settings,
} from './schema';

export const STORAGE_KEY = 'still.settings.v1';
const listeners = new Set<() => void>();
let error = '';
let locked = false;
function read(): Settings {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? persistedSettingsSchema.parse(JSON.parse(raw)) : defaultSettings();
}
let state: Settings;
try {
  state = read();
} catch {
  state = defaultSettings();
  locked = true;
  error =
    'Saved data could not be read. Your original data is preserved. Export a recovery copy or restore a backup in Your data.';
}
function emit() {
  listeners.forEach((fn) => fn());
}
export function notifyError(message: string) {
  error = message;
  emit();
}
export function clearError() {
  if (!locked) {
    error = '';
    emit();
  }
}
export function getSettings() {
  return state;
}
export function updateSettings(change: (current: Settings) => Settings): boolean {
  if (locked) {
    emit();
    return false;
  }
  try {
    const current = localStorage.getItem(STORAGE_KEY) ? read() : state;
    const next = settingsSchema.parse(change(current));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    state = next;
    error = '';
    emit();
    return true;
  } catch {
    notifyError(
      'Changes could not be saved. Storage may be full or unavailable. Export a backup before clearing data.',
    );
    return false;
  }
}
export function replaceSettings(next: Settings): boolean {
  try {
    const checked = settingsSchema.parse(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
    state = checked;
    locked = false;
    error = '';
    emit();
    return true;
  } catch {
    notifyError('Could not save the new settings. Existing settings have been preserved.');
    return false;
  }
}
export function updateProfile(profileId: string, change: (profile: Profile) => Profile) {
  return updateSettings((current) => ({
    ...current,
    profiles: current.profiles.map((p) => (p.id === profileId ? change(p) : p)),
  }));
}
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  try {
    state = read();
    locked = false;
    error = '';
  } catch {
    locked = true;
    error =
      'Another tab saved unreadable data. Existing data is preserved; open Your data to recover.';
  }
  emit();
});
export function useStore() {
  const [, render] = useState(0);
  useEffect(() => {
    const listener = () => render((v) => v + 1);
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return {
    settings: state,
    profile: state.profiles.find((p) => p.id === state.activeProfile)!,
    error,
    locked,
  };
}
