import { lazy, Suspense } from 'preact/compat';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { Background } from './components/Background';
import { Clock } from './components/Clock';
import { Search } from './components/Search';
import { Shortcuts } from './components/Shortcuts';
import { Icon } from './components/Icon';
import { ErrorBoundary } from './components/ErrorBoundary';
import { clearError, updateSettings, useStore } from './services/store';
import type { SettingsTab } from './settings/SettingsDrawer';
import { accentForeground } from './services/color';

const SettingsDrawer = lazy(() => import('./settings/SettingsDrawer'));
const CommandPalette = lazy(() => import('./components/CommandPalette'));
const WidgetGrid = lazy(() => import('./widgets/WidgetGrid'));

export default function App() {
  const { settings, profile, error, locked } = useStore();
  const [drawer, setDrawer] = useState<SettingsTab | null>(null);
  const [palette, setPalette] = useState(false);
  const [editing, setEditing] = useState(false);
  const appearance = profile.appearance;
  useLayoutEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.theme =
        appearance.theme === 'auto' ? (media.matches ? 'dark' : 'light') : appearance.theme;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [appearance.theme]);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const variables: Record<string, string> = {
      '--accent': appearance.accent,
      '--on-accent': accentForeground(appearance.accent),
      '--card-opacity': `${appearance.opacity}%`,
      '--radius': `${appearance.radius}px`,
      '--spacing': `${appearance.spacing}px`,
      '--page-width': `${appearance.width}px`,
      '--glass-blur': `${appearance.blur}px`,
      '--font-scale': `${appearance.scale / 100}`,
      '--user-font':
        appearance.font === 'serif'
          ? 'Georgia, "Times New Roman", serif'
          : appearance.font === 'mono'
            ? '"SFMono-Regular", Consolas, monospace'
            : '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    };
    Object.entries(variables).forEach(([key, value]) => root.style.setProperty(key, value));
    root.dataset.motion = appearance.motion ? 'on' : 'off';
  }, [appearance]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setDrawer(null);
        setPalette((p) => !p);
        return;
      }
      const target = e.target as HTMLElement;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        target.closest('input, textarea, select, [contenteditable="true"]') ||
        document.querySelector('dialog[open]')
      )
        return;
      if (e.key === '/') {
        const search = document.getElementById('main-search');
        if (search) {
          e.preventDefault();
          search.focus();
        }
      }
      if (e.key === 'Escape') setEditing(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const openSettings = (tab: SettingsTab) => {
    setPalette(false);
    setDrawer(tab);
  };
  const arrange = () => {
    setPalette(false);
    setDrawer(null);
    setEditing(true);
  };
  const empty =
    !profile.clock.visible &&
    !profile.clock.date &&
    !profile.greeting.visible &&
    !profile.search.visible &&
    !profile.shortcutsVisible &&
    !profile.widgets.length;
  return (
    <>
      <a class="skip-link" href="#main-content">
        Skip to content
      </a>
      <div class="app-shell">
        <header class="app-header">
          <a href="#main-content" class="brand" aria-label="Still home">
            <span class="brand-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            still<span class="brand-period">.</span>
          </a>
          <div class="header-mantra">YOUR SPACE, AT YOUR PACE</div>
          <div class="header-actions">
            <div class="profile-picker">
              <span class="status-dot" />
              <select
                aria-label="Active profile"
                value={profile.id}
                onChange={(e) =>
                  updateSettings((s) => ({ ...s, activeProfile: e.currentTarget.value }))
                }
              >
                {settings.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <Icon name="down" size={12} />
            </div>
            <button
              class="icon-button palette-trigger"
              aria-label="Open command palette"
              title="Quick actions · Ctrl / ⌘ K"
              onClick={() => setPalette(true)}
            >
              <Icon name="grid" size={19} />
            </button>
          </div>
        </header>
        {error && (
          <div class="error-banner" role="alert">
            <span>{error}</span>
            <button class="text-button" onClick={() => openSettings('data')}>
              Open Your data
            </button>
            {!locked && (
              <button class="icon-button" aria-label="Dismiss error" onClick={clearError}>
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
        )}
        <main
          id="main-content"
          tabIndex={-1}
          class={profile.widgets.length ? 'main-content has-widgets' : 'main-content'}
        >
          <section class="hero" aria-label="Your new tab">
            <Clock profile={profile} />
            {profile.search.visible && <Search profile={profile} />}
            {profile.shortcutsVisible && (
              <Shortcuts profile={profile} onEdit={() => openSettings('shortcuts')} />
            )}
            {empty && (
              <div class="empty-page">
                <h1>Space, just for you.</h1>
                <p>Add a little possibility whenever you’re ready.</p>
                <button class="button" onClick={() => openSettings('widgets')}>
                  Choose your essentials
                </button>
              </div>
            )}
          </section>
          {!!profile.widgets.length && (
            <>
              <div class="workspace-heading">
                <span class="eyebrow">
                  {editing ? 'MAKE ROOM, YOUR WAY' : 'A LITTLE ROOM TO FOCUS'}
                </span>
                <button class="text-button" onClick={() => setEditing((v) => !v)}>
                  <Icon name={editing ? 'check' : 'settings'} size={14} />
                  {editing ? 'Done arranging' : 'Arrange'}
                </button>
              </div>
              {editing && (
                <p class="arrange-hint">
                  Drag a widget header, or use the arrow buttons. Choose Wider to give it more room.
                </p>
              )}
              <ErrorBoundary key={profile.id}>
                <Suspense
                  fallback={
                    <p class="widget-caption" role="status">
                      Opening your space…
                    </p>
                  }
                >
                  <WidgetGrid
                    profile={profile}
                    editing={editing}
                    onSettings={() => openSettings('online')}
                  />
                </Suspense>
              </ErrorBoundary>
            </>
          )}
        </main>
        <footer class="app-footer">
          <p>A quieter corner of the internet.</p>
          <button class="privacy-link" onClick={() => openSettings('data')}>
            <Icon name="shield" size={14} />
            Local by design
          </button>
          <div class="footer-actions">
            <button
              class="keyboard-hint"
              aria-label="Open quick actions and keyboard shortcuts"
              onClick={() => setPalette(true)}
            >
              <kbd>⌘ / ctrl</kbd>
              <kbd>K</kbd>
              <span>Quick actions</span>
            </button>
            <button class="customize-button" onClick={() => openSettings('appearance')}>
              <Icon name="settings" size={17} />
              <span>Customize</span>
            </button>
          </div>
        </footer>
        <Background appearance={appearance} />
      </div>
      <Suspense
        fallback={
          <div class="loading-toast" role="status">
            Opening…
          </div>
        }
      >
        {drawer && (
          <ErrorBoundary>
            <SettingsDrawer
              key={drawer}
              initialTab={drawer}
              onClose={() => setDrawer(null)}
              onArrange={arrange}
            />
          </ErrorBoundary>
        )}
        {palette && (
          <ErrorBoundary>
            <CommandPalette
              profile={profile}
              settings={settings}
              onClose={() => setPalette(false)}
              onSettings={openSettings}
              onArrange={arrange}
            />
          </ErrorBoundary>
        )}
      </Suspense>
    </>
  );
}
