import { lazy, Suspense } from 'preact/compat';
import { useEffect, useState } from 'preact/hooks';
import type { Appearance } from '../services/schema';
import { getImage } from '../services/images';
import { notifyError } from '../services/store';
import { useNow } from '../services/time';

const OnlineBackground = lazy(() => import('./network/OnlineBackground'));

export function Background({ appearance }: { appearance: Appearance }) {
  const [image, setImage] = useState('');
  const now = useNow(60000);
  const ids = appearance.imageIds;
  const id = ids.length
    ? ids[
        appearance.rotate ? Math.floor(now / (appearance.rotationMinutes * 60000)) % ids.length : 0
      ]
    : undefined;
  useEffect(() => {
    let cancelled = false;
    let url = '';
    setImage('');
    if (appearance.background === 'image' && id)
      getImage(id)
        .then((blob) => {
          if (cancelled) return;
          if (!blob)
            throw new Error('Background image is missing. Choose another image in Appearance.');
          url = URL.createObjectURL(blob);
          setImage(url);
        })
        .catch((e) => {
          if (!cancelled)
            notifyError(e instanceof Error ? e.message : 'Could not load background.');
        });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [appearance.background, id]);
  if (appearance.background === 'online')
    return (
      <Suspense fallback={<div class="background background-aurora" aria-hidden="true" />}>
        <OnlineBackground appearance={appearance} />
      </Suspense>
    );
  return (
    <div
      class={`background background-${appearance.background}`}
      aria-hidden="true"
      style={{
        backgroundColor:
          appearance.background === 'solid' || appearance.background === 'image'
            ? appearance.backgroundColor
            : undefined,
      }}
    >
      {image && <div class="background-photo" style={{ backgroundImage: `url("${image}")` }} />}
      {(image || appearance.background === 'solid') && (
        <div class="background-overlay" style={{ opacity: appearance.overlay / 100 }} />
      )}
      <div class="ambient-grain" />
    </div>
  );
}
