import { useConnections } from '../services/network/connections';
import { useState } from 'preact/hooks';
import { createBackup, downloadJson, parseBackup, stageBackup } from '../services/backup';
import { defaultSettings } from '../services/schema';
import { clearImages } from '../services/images';
import { getSettings, notifyError, replaceSettings, STORAGE_KEY } from '../services/store';
import { Icon } from '../components/Icon';
export default function DataPanel() {
  const connections = useConnections();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [reset, setReset] = useState(false);
  const [pending, setPending] = useState<{ raw: string; profiles: number; images: number } | null>(
    null,
  );
  const perform = async (action: () => Promise<void>) => {
    setBusy(true);
    setStatus('');
    try {
      await action();
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div class="panel-content">
      <div class="section-heading">
        <h3>Yours. Always.</h3>
        <p>Your data lives on this device. Take it with you, or start fresh.</p>
      </div>
      <div class="privacy-card">
        <Icon name="shield" size={28} />
        <h4>A little peace of mind.</h4>
        <p>
          No tracking. No accounts. Online features require your consent. Your notes, tasks, images,
          and settings stay in this browser.
        </p>
        <div class="privacy-stats">
          <div>
            <strong>0</strong>
            <span>required permissions</span>
          </div>
          <div>
            <strong>0</strong>
            <span>trackers</span>
          </div>
          <div>
            <strong>{Object.values(connections).filter(Boolean).length}</strong>
            <span>online connections</span>
          </div>
        </div>
      </div>
      <fieldset class="settings-group">
        <legend>Backup & restore</legend>
        <p class="hint">
          Backups include every profile, note, task, habit history, recurring event, timer, and
          uploaded background. Keep the file somewhere private; it isn’t encrypted. Saved weather
          locations are included. Network consent and downloaded online photos are excluded.
        </p>
        <div class="button-row">
          <button
            class="button primary"
            disabled={busy}
            onClick={() =>
              void perform(async () => {
                downloadJson(
                  await createBackup(getSettings()),
                  `still-backup-${new Date().toISOString().slice(0, 10)}.json`,
                );
                setStatus('Backup downloaded. Keep it somewhere safe.');
              })
            }
          >
            <Icon name="download" size={17} />
            Export backup
          </button>
          <label class={`button file-button ${busy ? 'disabled' : ''}`}>
            <Icon name="upload" size={17} />
            Import backup
            <input
              aria-label="Import backup"
              type="file"
              accept=".json,application/json"
              disabled={busy}
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = '';
                if (file)
                  void perform(async () => {
                    if (file.size > 40 * 1024 * 1024)
                      throw new Error('Choose a backup under 40 MB.');
                    const raw = await file.text();
                    const backup = parseBackup(raw);
                    setPending({
                      raw,
                      profiles: backup.settings.profiles.length,
                      images: backup.images.length,
                    });
                  });
              }}
            />
          </label>
        </div>
        {pending && (
          <div class="inline-confirm">
            <h4>Replace your current data?</h4>
            <p>
              This backup contains {pending.profiles} profile(s) and {pending.images} background(s).
              All current profiles will be replaced and online connections disabled. Export first to
              keep a copy.
            </p>
            <div class="button-row">
              <button
                class="button primary small"
                disabled={busy}
                onClick={() =>
                  void perform(async () => {
                    const staged = await stageBackup(pending.raw);
                    try {
                      await (await import('../services/network/connections')).resetConnections();
                    } catch (error) {
                      await staged.rollback();
                      throw error;
                    }
                    if (!replaceSettings(staged.settings)) {
                      await staged.rollback();
                      throw new Error('Restore failed. Existing settings were preserved.');
                    }
                    setPending(null);
                    setStatus('Backup restored successfully.');
                  })
                }
              >
                Restore this backup
              </button>
              <button class="button small" disabled={busy} onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
        <div role="status" class="hint">
          {busy ? 'Working on your data…' : status}
        </div>
      </fieldset>
      <fieldset class="settings-group">
        <legend>Privacy, in plain language</legend>
        <div class="privacy-detail">
          <h4>What stays here</h4>
          <p>
            Settings and widget content are stored in this browser’s local storage. Photos are
            resized and re-encoded locally to remove original metadata, then stored in IndexedDB.
            Nothing is synced to an account.
          </p>
          <h4>When you leave this page</h4>
          <p>
            Submitting a search sends your query to your selected search engine. Opening a shortcut
            visits that website. Those sites receive ordinary connection information, such as your
            IP address, and follow their own privacy policies.
          </p>
          <h4>No invisible connections</h4>
          <p>
            Weather, Wikipedia suggestions, and Commons wallpapers are off by default. Online
            settings explain each provider and the data sent before you enable it. No analytics or
            browsing-history access. All fonts and icons are bundled or already on your device.
          </p>
          <h4>Your browser, your control</h4>
          <p>
            This storage is not encrypted. Avoid secrets in notes. Removing the extension removes
            its local data. Clearing browser data may also remove local content. Export a backup
            first.
          </p>
        </div>
      </fieldset>
      <fieldset class="settings-group">
        <legend>Recovery & reset</legend>
        <button
          class="button small"
          onClick={() => {
            try {
              downloadJson(
                { format: 'still-recovery', raw: localStorage.getItem(STORAGE_KEY) },
                'still-recovery.json',
              );
              setStatus(
                'Raw recovery copy downloaded. This is for manual recovery, not automatic import.',
              );
            } catch {
              notifyError('Storage could not be accessed for recovery.');
            }
          }}
        >
          Export raw recovery copy
        </button>
        <p class="hint">
          Use a recovery copy if stored data cannot be read. It preserves the original storage for
          manual repair.
        </p>
        {!reset ? (
          <button class="text-button danger-text" onClick={() => setReset(true)}>
            <Icon name="reset" size={15} />
            Reset everything
          </button>
        ) : (
          <div class="inline-confirm">
            <h4>Start with a clean slate?</h4>
            <p>
              This deletes all profiles, notes, tasks, habits, events, and local photos. It cannot
              be undone.
            </p>
            <div class="button-row">
              <button
                class="button danger"
                disabled={busy}
                onClick={() =>
                  void perform(async () => {
                    await (await import('../services/network/connections')).resetConnections();
                    if (!replaceSettings(defaultSettings()))
                      throw new Error('Reset could not be saved.');
                    await clearImages();
                    setReset(false);
                    setPending(null);
                    setStatus('Everything has been reset. A fresh start.');
                  })
                }
              >
                Delete all data
              </button>
              <button class="button" disabled={busy} onClick={() => setReset(false)}>
                Keep my data
              </button>
            </div>
          </div>
        )}
      </fieldset>
    </div>
  );
}
