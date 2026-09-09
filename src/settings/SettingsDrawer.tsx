import { lazy, Suspense } from 'preact/compat';
import { useState } from 'preact/hooks';
import { useStore } from '../services/store';
import { Modal } from '../components/Modal';
import { Icon } from '../components/Icon';
import { ErrorBoundary } from '../components/ErrorBoundary';
const Appearance = lazy(() => import('./AppearancePanel'));
const Widgets = lazy(() => import('./WidgetsPanel'));
const Shortcuts = lazy(() => import('./ShortcutsPanel'));
const Profiles = lazy(() => import('./ProfilesPanel'));
const Online = lazy(() => import('./online/OnlinePanel'));
const Data = lazy(() => import('./DataPanel'));
export type SettingsTab = 'appearance' | 'widgets' | 'shortcuts' | 'profiles' | 'data' | 'online';
const tabs: { id: SettingsTab; name: string; icon: string }[] = [
  { id: 'appearance', name: 'Appearance', icon: 'sun' },
  { id: 'widgets', name: 'Widgets', icon: 'grid' },
  { id: 'shortcuts', name: 'Shortcuts', icon: 'link' },
  { id: 'profiles', name: 'Profiles', icon: 'user' },
  { id: 'online', name: 'Online', icon: 'world' },
  { id: 'data', name: 'Your data', icon: 'shield' },
];
export default function SettingsDrawer({
  initialTab,
  onClose,
  onArrange,
}: {
  initialTab: SettingsTab;
  onClose: () => void;
  onArrange: () => void;
}) {
  const [tab, setTab] = useState(initialTab);
  const { profile, settings, error } = useStore();
  return (
    <Modal drawer title="Make it yours" onClose={onClose}>
      <nav class="settings-tabs" aria-label="Customization sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => setTab(t.id)}
          >
            <Icon name={t.icon} size={17} />
            <span>{t.name}</span>
          </button>
        ))}
      </nav>
      <div class="drawer-content">
        {error && (
          <p class="inline-error" role="alert">
            {error}
          </p>
        )}
        <ErrorBoundary>
          <Suspense
            fallback={
              <p class="panel-content" role="status">
                Opening your settings…
              </p>
            }
          >
            {tab === 'appearance' && (
              <Appearance profile={profile} key={profile.id} onOnline={() => setTab('online')} />
            )}
            {tab === 'widgets' && <Widgets profile={profile} onArrange={onArrange} />}
            {tab === 'shortcuts' && <Shortcuts profile={profile} key={profile.id} />}
            {tab === 'profiles' && <Profiles profile={profile} settings={settings} />}
            {tab === 'online' && <Online profile={profile} key={profile.id} />}
            {tab === 'data' && <Data />}
          </Suspense>
        </ErrorBoundary>
      </div>
      <footer class="drawer-footer">
        <span>
          <span class="status-dot" />
          {error ? 'Check storage status' : 'Saved on this device'}
        </span>
        <span>Still · v0.2.0</span>
      </footer>
    </Modal>
  );
}
