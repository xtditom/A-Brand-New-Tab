import { useState } from 'preact/hooks';
import { defaultProfile, type Appearance, type Profile } from '../services/schema';
import { getSettings, notifyError, updateProfile } from '../services/store';
import { deleteImage, prepareImage, saveImage } from '../services/images';
import { Field, Range, Toggle } from './Controls';
import { Icon } from '../components/Icon';

export default function AppearancePanel({
  profile,
  onOnline,
}: {
  profile: Profile;
  onOnline: () => void;
}) {
  const a = profile.appearance;
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Appearance>(key: K, value: Appearance[K]) =>
    updateProfile(profile.id, (p) => ({ ...p, appearance: { ...p.appearance, [key]: value } }));
  const upload = async (file: File) => {
    setBusy(true);
    let id: string | undefined;
    try {
      id = await saveImage(await prepareImage(file));
      const imageId = id;
      if (
        !updateProfile(profile.id, (p) => ({
          ...p,
          appearance: {
            ...p.appearance,
            imageIds: [...p.appearance.imageIds, imageId],
            background: 'image',
          },
        }))
      )
        await deleteImage(imageId);
    } catch (error) {
      if (id) await deleteImage(id).catch(() => {});
      notifyError((error as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: string) => {
    if (
      updateProfile(profile.id, (p) => ({
        ...p,
        appearance: { ...p.appearance, imageIds: p.appearance.imageIds.filter((i) => i !== id) },
      })) &&
      !getSettings().profiles.some((p) => p.appearance.imageIds.includes(id))
    ) {
      try {
        await deleteImage(id);
      } catch (e) {
        notifyError((e as Error).message);
      }
    }
  };
  return (
    <div class="panel-content">
      <div class="section-heading">
        <h3>Your kind of calm.</h3>
        <p>Set the mood. Make yourself at home.</p>
      </div>
      <fieldset class="settings-group">
        <legend>Theme</legend>
        <div class="theme-options">
          {(['light', 'dark', 'auto'] as const).map((theme) => (
            <button
              class={`theme-option theme-preview-${theme}`}
              aria-pressed={a.theme === theme}
              onClick={() => set('theme', theme)}
              key={theme}
            >
              <span class="theme-mini">
                <i />
                <i />
                <i />
              </span>
              <span>
                <Icon
                  name={theme === 'light' ? 'sun' : theme === 'dark' ? 'moon' : 'settings'}
                  size={15}
                />
                {theme === 'auto' ? 'System' : theme[0].toUpperCase() + theme.slice(1)}
                {a.theme === theme && <Icon name="check" size={14} />}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset class="settings-group">
        <legend>Accent color</legend>
        <div class="color-options">
          {['#c5d7b5', '#b4c8e4', '#d5c9e7', '#dfb49d', '#e4cf91'].map((color) => (
            <button
              key={color}
              class="color-swatch"
              style={{ background: color }}
              aria-label={`Accent ${color}`}
              aria-pressed={a.accent === color}
              onClick={() => set('accent', color)}
            >
              {a.accent === color && <Icon name="check" size={16} />}
            </button>
          ))}
          <label class="custom-color" title="Custom accent">
            <Icon name="plus" size={18} />
            <input
              aria-label="Custom accent color"
              type="color"
              value={a.accent}
              onInput={(e) => set('accent', e.currentTarget.value)}
            />
          </label>
        </div>
      </fieldset>
      <fieldset class="settings-group">
        <legend>Background</legend>
        <div class="background-options">
          {(['aurora', 'dusk', 'sand', 'solid', 'image'] as const).map((bg) => (
            <button
              key={bg}
              class={`background-option preview-${bg}`}
              aria-pressed={a.background === bg}
              onClick={() => set('background', bg)}
            >
              <span>{bg === 'image' ? <Icon name="image" /> : null}</span>
              <small>{bg === 'image' ? 'Your photo' : bg[0].toUpperCase() + bg.slice(1)}</small>
              {a.background === bg && <Icon name="check" className="selected-check" size={14} />}
            </button>
          ))}
        </div>
        <p class="hint">
          {a.background === 'online'
            ? 'An online wallpaper is active in this profile.'
            : 'Want an occasional change of scenery?'}
        </p>
        <button class="text-button" onClick={onOnline}>
          Explore optional online wallpapers
        </button>
        {(a.background === 'solid' || a.background === 'image') && (
          <Field label="Background color">
            <input
              type="color"
              value={a.backgroundColor}
              onInput={(e) => set('backgroundColor', e.currentTarget.value)}
            />
          </Field>
        )}
        {a.background === 'image' && (
          <div class="image-settings">
            <label class={`upload-box ${busy || a.imageIds.length >= 6 ? 'disabled' : ''}`}>
              <Icon name="upload" />
              <span>
                {busy ? 'Preparing your image…' : 'Choose a photo'}
                <small>JPG, PNG, WebP · up to 5 MB · stays on this device</small>
              </span>
              <input
                aria-label="Upload background image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy || a.imageIds.length >= 6}
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  if (file) void upload(file);
                  e.currentTarget.value = '';
                }}
              />
            </label>
            <ul class="image-list">
              {a.imageIds.map((id, i) => (
                <li key={id}>
                  <span>
                    Photo {i + 1}
                    {i === 0 && !a.rotate ? ' · current' : ''}
                  </span>
                  <div>
                    {i > 0 && (
                      <button
                        class="text-button"
                        onClick={() => set('imageIds', [id, ...a.imageIds.filter((v) => v !== id)])}
                      >
                        Use photo
                      </button>
                    )}
                    <button
                      class="icon-button"
                      aria-label={`Remove photo ${i + 1}`}
                      onClick={() => void remove(id)}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            {!a.imageIds.length && <p class="hint">Upload a photo to use this background.</p>}
            <Toggle
              label="Rotate my photos"
              description="Up to six photos, automatically switched while a tab is open."
              checked={a.rotate}
              onChange={(v) => set('rotate', v)}
            />
            {a.rotate && (
              <Field label="Change photo every">
                <select
                  value={a.rotationMinutes}
                  onChange={(e) => set('rotationMinutes', Number(e.currentTarget.value))}
                >
                  {[1, 15, 60, 1440].map((v) => (
                    <option key={v} value={v}>
                      {v === 1440 ? 'Day' : `${v} minutes`}
                    </option>
                  ))}
                  {![1, 15, 60, 1440].includes(a.rotationMinutes) && (
                    <option value={a.rotationMinutes}>{a.rotationMinutes} minutes</option>
                  )}
                </select>
              </Field>
            )}
          </div>
        )}
        {['image', 'solid', 'online'].includes(a.background) && (
          <Range
            label="Background dimming"
            min={0}
            max={85}
            value={a.overlay}
            unit="%"
            onChange={(v) => set('overlay', v)}
          />
        )}
      </fieldset>
      <fieldset class="settings-group">
        <legend>Finishing touches</legend>
        <Field label="Typography">
          <select
            value={a.font}
            onChange={(e) => set('font', e.currentTarget.value as Appearance['font'])}
          >
            <option value="system">Modern · system sans</option>
            <option value="serif">Editorial · serif</option>
            <option value="mono">Technical · monospace</option>
          </select>
        </Field>
        <Range
          label="Text size"
          min={85}
          max={120}
          value={a.scale}
          unit="%"
          onChange={(v) => set('scale', v)}
        />
        <Range
          label="Page width"
          min={720}
          max={1440}
          step={40}
          value={a.width}
          unit="px"
          onChange={(v) => set('width', v)}
        />
        <Range
          label="Widget spacing"
          min={12}
          max={36}
          value={a.spacing}
          unit="px"
          onChange={(v) => set('spacing', v)}
        />
        <Range
          label="Corner radius"
          min={0}
          max={32}
          value={a.radius}
          unit="px"
          onChange={(v) => set('radius', v)}
        />
        <Range
          label="Card opacity"
          min={60}
          max={100}
          value={a.opacity}
          unit="%"
          onChange={(v) => set('opacity', v)}
        />
        <Range
          label="Glass blur"
          min={0}
          max={24}
          value={a.blur}
          unit="px"
          onChange={(v) => set('blur', v)}
        />
        <Toggle
          label="Subtle motion"
          description="Always respects your system’s reduced-motion setting."
          checked={a.motion}
          onChange={(v) => set('motion', v)}
        />
      </fieldset>
      <button
        class="text-button"
        onClick={() =>
          updateProfile(profile.id, (p) => ({
            ...p,
            appearance: { ...defaultProfile().appearance, imageIds: p.appearance.imageIds },
          }))
        }
      >
        <Icon name="reset" size={14} />
        Reset appearance
      </button>
    </div>
  );
}
