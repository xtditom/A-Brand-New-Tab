import { useEffect, useState } from 'preact/hooks';
import type { Appearance } from '../../services/schema';
import { useConnections } from '../../services/network/connections';
import { getWallpaper, wallpaperSlot, type Credit } from '../../services/network/wallpaper';
import { useNow, usePageVisible } from '../../services/time';
export default function OnlineBackground({ appearance }: { appearance: Appearance }) {
  const { wallpaper: enabled } = useConnections();
  const [photo, setPhoto] = useState<{ url: string; credit: Credit; stale: boolean }>();
  const [status, setStatus] = useState('');
  const visible = usePageVisible();
  const now = useNow(60000);
  const slot = wallpaperSlot(appearance.wallpaper, now);
  useEffect(() => {
    const controller = new AbortController();
    let url = '';
    setPhoto(undefined);
    setStatus(
      enabled
        ? 'Loading your landscape…'
        : 'Online wallpaper is off. Enable it in Online settings.',
    );
    if (enabled && visible)
      void getWallpaper(slot, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          url = URL.createObjectURL(result.data.blob);
          setPhoto({ url, credit: result.data.credit, stale: result.stale });
          setStatus('');
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            setStatus(error instanceof Error ? error.message : 'Wallpaper unavailable.');
        });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [enabled, slot, visible]);
  return (
    <>
      <div class="background background-aurora" aria-hidden="true">
        {photo && (
          <>
            <div class="background-photo" style={{ backgroundImage: `url("${photo.url}")` }} />
            <div class="background-overlay" style={{ opacity: appearance.overlay / 100 }} />
          </>
        )}
      </div>
      <aside class="wallpaper-credit" aria-label="Wallpaper attribution">
        {photo ? (
          <>
            <a href={photo.credit.source} target="_blank" rel="noreferrer">
              {photo.credit.title}
            </a>{' '}
            · {photo.credit.artist} ·{' '}
            <a href={photo.credit.licenseUrl} target="_blank" rel="noreferrer">
              {photo.credit.license}
            </a>
            <span>
              Resized & cropped · same image license{photo.stale ? ' · saved offline copy' : ''}
            </span>
          </>
        ) : (
          <span role="status">{status}</span>
        )}
      </aside>
    </>
  );
}
