import { assertConnected, type Connection } from './connections';
export type CacheEntry<T> = { id: string; feature: Connection; at: number; data: T };
let database: Promise<IDBDatabase> | undefined;
function open() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('still.network', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('entries', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      database = undefined;
      reject(new Error('Online cache is unavailable.'));
    };
  }));
}
async function operation<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('entries', mode);
    const request = action(transaction.objectStore('entries'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () =>
      reject(new Error('Could not update online cache.'));
  });
}
export async function clearFeatureCache(feature: Connection) {
  const rows = await operation<CacheEntry<unknown>[]>('readonly', (store) => store.getAll());
  await Promise.all(
    rows
      .filter((row) => row.feature === feature)
      .map((row) => operation('readwrite', (store) => store.delete(row.id))),
  );
}
export async function cached<T>(
  feature: Connection,
  key: string,
  ttl: number,
  staleAge: number,
  fetchData: () => Promise<T>,
  signal: AbortSignal,
  validate: (value: unknown) => T,
): Promise<CacheEntry<T> & { stale: boolean }> {
  const id = `${feature}:${key}`;
  const run = async () => {
    await assertConnected(feature);
    signal.throwIfAborted();
    let saved = await operation<CacheEntry<T> | undefined>('readonly', (store) => store.get(id));
    if (saved) {
      try {
        saved = { ...saved, data: validate(saved.data) };
      } catch {
        await operation('readwrite', (store) => store.delete(id));
        saved = undefined;
      }
    }
    await assertConnected(feature);
    signal.throwIfAborted();
    const age = saved ? Date.now() - saved.at : Infinity;
    if (saved && age >= 0 && age < ttl) return { ...saved, stale: false };
    try {
      const data = await fetchData();
      await assertConnected(feature);
      signal.throwIfAborted();
      const entry = { id, feature, at: Date.now(), data };
      // Bound caches to eight weather locations and three wallpapers.
      const rows = await operation<CacheEntry<unknown>[]>('readonly', (store) => store.getAll());
      const limit = feature === 'weather' ? 8 : 3;
      const previous = rows
        .filter((row) => row.feature === feature && row.id !== id)
        .sort((a, b) => b.at - a.at);
      for (const row of previous.slice(limit - 1))
        await operation('readwrite', (store) => store.delete(row.id));
      await assertConnected(feature);
      signal.throwIfAborted();
      await operation('readwrite', (store) => store.put(entry));
      // A revocation can race an IndexedDB transaction; remove any late write.
      try {
        await assertConnected(feature);
        signal.throwIfAborted();
      } catch (error) {
        await operation('readwrite', (store) => store.delete(id));
        throw error;
      }
      return { ...entry, stale: false };
    } catch (error) {
      await assertConnected(feature);
      signal.throwIfAborted();
      if (saved && age >= 0 && age < staleAge) return { ...saved, stale: true };
      throw error;
    }
  };
  return navigator.locks
    ? navigator.locks.request(`still:cache:${feature}`, { signal }, run)
    : run();
}

export async function latestCached<T>(
  feature: Connection,
  maximumAge: number,
  signal: AbortSignal,
  validate: (value: unknown) => T,
) {
  const rows = await operation<CacheEntry<unknown>[]>('readonly', (store) => store.getAll());
  await assertConnected(feature);
  signal.throwIfAborted();
  for (const row of rows
    .filter(
      (row) =>
        row.feature === feature && Date.now() - row.at >= 0 && Date.now() - row.at < maximumAge,
    )
    .sort((a, b) => b.at - a.at)) {
    try {
      return { ...row, data: validate(row.data), stale: true };
    } catch {
      /* Skip corrupted entries. */
    }
  }
  return undefined;
}
