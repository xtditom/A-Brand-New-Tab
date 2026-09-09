import { newId } from './schema';

// 48 distinct photos at this limit leave room in the 40 MB JSON backup envelope.
export const MAX_STORED_IMAGE_BYTES = 512 * 1024;
let database: Promise<IDBDatabase> | undefined;
function db() {
  if (!database)
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('still.images', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('images');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        database = undefined;
        reject(new Error('Local image storage is unavailable.'));
      };
    });
  return database;
}
async function transaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const connection = await db();
  return new Promise((resolve, reject) => {
    const tx = connection.transaction('images', mode);
    const request = action(tx.objectStore('images'));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = tx.onabort = () =>
      reject(new Error('Could not access image storage. It may be full.'));
  });
}
export async function getImage(id: string): Promise<Blob | undefined> {
  return transaction('readonly', (store) => store.get(id));
}
export async function deleteImage(id: string) {
  await transaction('readwrite', (store) => store.delete(id));
}
export async function clearImages() {
  await transaction('readwrite', (store) => store.clear());
}
export async function saveImage(blob: Blob): Promise<string> {
  const id = newId();
  await transaction('readwrite', (store) => store.put(blob, id));
  return id;
}
export async function prepareImage(file: Blob): Promise<Blob> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)
    throw new Error('Choose a JPG, PNG, or WebP image under 5 MB.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('This image could not be decoded.');
  });
  try {
    if (bitmap.width * bitmap.height > 32000000)
      throw new Error('Choose an image smaller than 32 megapixels.');
    let scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable.');
    for (let attempt = 0; attempt < 10; attempt++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const encoded = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Could not prepare image.'))),
          'image/webp',
          0.85,
        ),
      );
      if (encoded.size <= MAX_STORED_IMAGE_BYTES) return encoded;
      scale *= 0.8;
    }
    throw new Error('This photo could not be optimized. Try a smaller image.');
  } finally {
    bitmap.close();
  }
}
export function imageDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read image.'));
    reader.readAsDataURL(blob);
  });
}
