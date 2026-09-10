import { lazy, Suspense } from 'preact/compat';
import { useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import type { Profile, WidgetId } from '../services/schema';
import { updateProfile } from '../services/store';
import { Icon } from '../components/Icon';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { catalog } from './catalog';

const widgets: Record<WidgetId, ComponentType<{ profile: Profile; onSettings: () => void }>> = {
  habits: lazy(() => import('./habits/Habits')),
  weather: lazy(() => import('./Weather')),
  tasks: lazy(() => import('./Productivity').then((m) => ({ default: m.Tasks }))),
  notes: lazy(() => import('./Productivity').then((m) => ({ default: m.Notes }))),
  focus: lazy(() => import('./Productivity').then((m) => ({ default: m.Focus }))),
  pomodoro: lazy(() => import('./Timers').then((m) => ({ default: m.Pomodoro }))),
  timer: lazy(() => import('./Timers').then((m) => ({ default: m.Timer }))),
  calculator: lazy(() => import('./Calculator')),
  calendar: lazy(() => import('./Calendar')),
  world: lazy(() => import('./Perspective').then((m) => ({ default: m.WorldClocks }))),
  quote: lazy(() => import('./Perspective').then((m) => ({ default: m.Quote }))),
};
export default function WidgetGrid({
  profile,
  editing,
  onSettings,
}: {
  profile: Profile;
  editing: boolean;
  onSettings: () => void;
}) {
  const [dragged, setDragged] = useState<WidgetId | null>(null);
  const move = (id: WidgetId, to: number) =>
    updateProfile(profile.id, (p) => {
      const list = [...p.widgets];
      const from = list.findIndex((w) => w.id === id);
      if (from < 0 || to < 0 || to >= list.length) return p;
      list.splice(to, 0, list.splice(from, 1)[0]);
      return { ...p, widgets: list };
    });
  return (
    <section class={`widget-grid ${editing ? 'editing' : ''}`} aria-label="Your widgets">
      {profile.widgets.map((widget, index) => {
        const Widget = widgets[widget.id];
        const info = catalog.find((w) => w.id === widget.id)!;
        return (
          <article
            key={`${profile.id}:${widget.id}`}
            class={`widget-card ${widget.size === 'wide' ? 'widget-wide' : ''}`}
            aria-label={info.name}
            onDragOver={(e) => {
              if (editing) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragged) move(dragged, index);
              setDragged(null);
            }}
          >
            <header
              class="widget-header"
              draggable={editing}
              onDragStart={(e) => {
                setDragged(widget.id);
                e.dataTransfer?.setData('text/plain', widget.id);
              }}
              onDragEnd={() => setDragged(null)}
            >
              <h2>
                <Icon name={info.icon} size={16} />
                {info.name}
              </h2>
              {editing && <span class="widget-edit-label">DRAG TO MOVE</span>}
            </header>
            {editing && (
              <div class="widget-controls">
                <button
                  class="icon-button"
                  aria-label={`Move ${info.name} earlier`}
                  disabled={index === 0}
                  onClick={() => move(widget.id, index - 1)}
                >
                  <Icon name="up" size={16} />
                </button>
                <button
                  class="icon-button"
                  aria-label={`Move ${info.name} later`}
                  disabled={index === profile.widgets.length - 1}
                  onClick={() => move(widget.id, index + 1)}
                >
                  <Icon name="down" size={16} />
                </button>
                <button
                  class="button small"
                  aria-label={`Resize ${info.name}`}
                  onClick={() =>
                    updateProfile(profile.id, (p) => ({
                      ...p,
                      widgets: p.widgets.map((w) =>
                        w.id === widget.id
                          ? { ...w, size: w.size === 'wide' ? 'normal' : 'wide' }
                          : w,
                      ),
                    }))
                  }
                >
                  <Icon name="expand" size={14} />
                  {widget.size === 'wide' ? 'Narrower' : 'Wider'}
                </button>
                <button
                  class="icon-button"
                  aria-label={`Hide ${info.name}`}
                  onClick={() =>
                    updateProfile(profile.id, (p) => ({
                      ...p,
                      widgets: p.widgets.filter((w) => w.id !== widget.id),
                    }))
                  }
                >
                  <Icon name="close" size={16} />
                </button>
              </div>
            )}
            <ErrorBoundary>
              <Suspense
                fallback={
                  <p class="widget-caption" role="status">
                    Loading {info.name.toLowerCase()}…
                  </p>
                }
              >
                <Widget profile={profile} onSettings={onSettings} />
              </Suspense>
            </ErrorBoundary>
          </article>
        );
      })}
    </section>
  );
}
