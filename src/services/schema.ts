import { z } from 'zod';

export const widgetIds = [
  'tasks',
  'notes',
  'focus',
  'pomodoro',
  'timer',
  'calculator',
  'calendar',
  'world',
  'quote',
  'weather',
] as const;
export type WidgetId = (typeof widgetIds)[number];
const id = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-zA-Z0-9_-]+$/);
const uniqueIds = (items: { id: string }[]) =>
  new Set(items.map((item) => item.id)).size === items.length;
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const text = (max: number) => z.string().max(max);
export function safeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export const engines = {
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
  brave: { name: 'Brave', url: 'https://search.brave.com/search?q=' },
  ecosia: { name: 'Ecosia', url: 'https://www.ecosia.org/search?q=' },
} as const;
export const appearanceSchema = z.object({
  theme: z.enum(['dark', 'light', 'auto']),
  accent: color,
  background: z.enum(['aurora', 'dusk', 'sand', 'solid', 'image', 'online']),
  backgroundColor: color,
  wallpaper: z
    .object({
      rotation: z.enum(['off', 'daily', 'hourly']),
      index: z.number().int().min(0).max(1000000),
    })
    .default({ rotation: 'daily', index: 0 }),
  imageIds: z
    .array(id)
    .max(6)
    .refine((items) => new Set(items).size === items.length, 'Duplicate image.'),
  rotate: z.boolean(),
  rotationMinutes: z.number().int().min(1).max(1440),
  overlay: z.number().min(0).max(85),
  blur: z.number().min(0).max(24),
  opacity: z.number().min(60).max(100),
  radius: z.number().min(0).max(32),
  spacing: z.number().min(12).max(36),
  width: z.number().min(720).max(1440),
  font: z.enum(['system', 'serif', 'mono']),
  scale: z.number().min(85).max(120),
  motion: z.boolean(),
});
export const clockSchema = z.object({
  visible: z.boolean(),
  style: z.enum(['digital', 'analog']),
  hour12: z.boolean(),
  seconds: z.boolean(),
  date: z.boolean(),
});
export const shortcutSchema = z.object({
  id,
  name: text(30).min(1),
  url: text(2048).refine(
    (v) => safeUrl(v) !== null,
    'Use an HTTP or HTTPS URL without credentials.',
  ),
  color,
});
const timerSchema = z.object({
  mode: z.enum(['countdown', 'stopwatch']),
  duration: z.number().int().min(1).max(86400),
  remaining: z.number().min(0).max(86400000),
  startedAt: z.number().min(0).nullable(),
});
export const profileSchema = z.object({
  id,
  name: text(30).min(1),
  appearance: appearanceSchema,
  clock: clockSchema,
  greeting: z.object({ visible: z.boolean(), name: text(40), message: text(120) }),
  search: z.object({
    visible: z.boolean(),
    engine: z.enum(['duckduckgo', 'google', 'bing', 'brave', 'ecosia']),
    newTab: z.boolean(),
  }),
  shortcutsVisible: z.boolean(),
  shortcuts: z.array(shortcutSchema).max(40).refine(uniqueIds, 'Duplicate shortcut.'),
  widgets: z
    .array(z.object({ id: z.enum(widgetIds), size: z.enum(['normal', 'wide']) }))
    .max(widgetIds.length)
    .refine((v) => new Set(v.map((w) => w.id)).size === v.length, 'Duplicate widget.'),
  tasks: z
    .array(z.object({ id, text: text(240).min(1), done: z.boolean() }))
    .max(100)
    .refine(uniqueIds, 'Duplicate task.'),
  notes: text(20000),
  weather: z
    .object({
      location: z
        .object({
          name: text(120).min(1),
          latitude: z.number().min(-90).max(90),
          longitude: z.number().min(-180).max(180),
        })
        .nullable(),
      units: z.enum(['celsius', 'fahrenheit']),
    })
    .default({ location: null, units: 'celsius' }),
  focus: z.object({ text: text(200), done: z.boolean() }),
  pomodoro: z.object({
    phase: z.enum(['focus', 'break']),
    minutes: z.number().int().min(1).max(90),
    timer: timerSchema,
  }),
  timer: timerSchema,
  events: z
    .array(
      z.object({
        id,
        date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .refine(
            (v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v,
          ),
        text: text(120).min(1),
      }),
    )
    .max(200)
    .refine(uniqueIds, 'Duplicate event.'),
  zones: z
    .array(
      z
        .string()
        .max(80)
        .refine((value) => {
          try {
            new Intl.DateTimeFormat('en', { timeZone: value });
            return true;
          } catch {
            return false;
          }
        }),
    )
    .max(6),
});
export const settingsSchema = z
  .object({
    version: z.literal(2),
    activeProfile: id,
    profiles: z.array(profileSchema).min(1).max(8),
  })
  .refine((v) => v.profiles.some((p) => p.id === v.activeProfile), 'Active profile is missing.')
  .refine(
    (v) => new Set(v.profiles.map((p) => p.id)).size === v.profiles.length,
    'Duplicate profile.',
  );
// Read old documents without writing until the next successful user edit.
export const persistedSettingsSchema = z.preprocess((value) => {
  if (typeof value === 'object' && value !== null && 'version' in value && value.version === 1)
    return { ...value, version: 2 };
  return value;
}, settingsSchema);
export type Settings = z.infer<typeof settingsSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type Appearance = z.infer<typeof appearanceSchema>;
export type Shortcut = z.infer<typeof shortcutSchema>;
export type TimerState = z.infer<typeof timerSchema>;
export const newId = () => crypto.randomUUID();

export function defaultProfile(name = 'Personal', profileId: string = newId()): Profile {
  return {
    id: profileId,
    name,
    appearance: {
      theme: 'dark',
      accent: '#c5d7b5',
      background: 'aurora',
      backgroundColor: '#171b19',
      wallpaper: { rotation: 'daily', index: 0 },
      imageIds: [],
      rotate: false,
      rotationMinutes: 60,
      overlay: 35,
      blur: 12,
      opacity: 85,
      radius: 20,
      spacing: 20,
      width: 1080,
      font: 'system',
      scale: 100,
      motion: true,
    },
    clock: { visible: true, style: 'digital', hour12: false, seconds: false, date: true },
    greeting: { visible: true, name: '', message: '' },
    search: { visible: true, engine: 'duckduckgo', newTab: false },
    shortcutsVisible: true,
    shortcuts: [
      { id: 'mail', name: 'Mail', url: 'https://mail.google.com/', color: '#dfb49d' },
      { id: 'calendar', name: 'Calendar', url: 'https://calendar.google.com/', color: '#b4c8e4' },
      { id: 'github', name: 'GitHub', url: 'https://github.com/', color: '#d5c9e7' },
      { id: 'figma', name: 'Figma', url: 'https://www.figma.com/', color: '#c5d7b5' },
    ],
    widgets: [],
    tasks: [],
    notes: '',
    weather: { location: null, units: 'celsius' },
    focus: { text: '', done: false },
    pomodoro: {
      phase: 'focus',
      minutes: 25,
      timer: { mode: 'countdown', duration: 1500, remaining: 1500000, startedAt: null },
    },
    timer: { mode: 'countdown', duration: 300, remaining: 300000, startedAt: null },
    events: [],
    zones: ['America/New_York', 'Europe/London', 'Asia/Tokyo'],
  };
}
export function defaultSettings(): Settings {
  const profile = defaultProfile('Personal', 'personal');
  return { version: 2, activeProfile: profile.id, profiles: [profile] };
}
