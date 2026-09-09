import { z } from 'zod';
import { persistedSettingsSchema, type Settings } from './schema';
import { deleteImage, getImage, imageDataUrl, prepareImage, saveImage } from './images';

const backupSchema = z
  .object({
    format: z.literal('still-backup'),
    version: z.literal(1),
    exportedAt: z.string().max(80),
    settings: persistedSettingsSchema,
    images: z
      .array(
        z.object({
          id: z.string().min(1).max(80),
          data: z
            .string()
            .max(7 * 1024 * 1024)
            .regex(/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/),
        }),
      )
      .max(48),
  })
  .refine((v) => new Set(v.images.map((i) => i.id)).size === v.images.length, 'Duplicate image.');
export function parseBackup(raw: string) {
  if (raw.length > 40 * 1024 * 1024) throw new Error('Backup must be under 40 MB.');
  const parsed = backupSchema.safeParse(JSON.parse(raw));
  if (!parsed.success)
    throw new Error('This is not a supported Still backup. No settings were changed.');
  const ids = new Set(parsed.data.images.map((i) => i.id));
  if (parsed.data.settings.profiles.some((p) => p.appearance.imageIds.some((id) => !ids.has(id))))
    throw new Error('This backup is missing a background image.');
  return parsed.data;
}
export async function createBackup(settings: Settings) {
  const ids = [...new Set(settings.profiles.flatMap((p) => p.appearance.imageIds))];
  const images = await Promise.all(
    ids.map(async (id) => {
      const blob = await getImage(id);
      if (!blob)
        throw new Error('A saved background is missing. Remove it in Appearance before exporting.');
      return { id, data: await imageDataUrl(blob) };
    }),
  );
  return {
    format: 'still-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    images,
  };
}
export async function stageBackup(
  raw: string,
): Promise<{ settings: Settings; rollback: () => Promise<void> }> {
  const backup = parseBackup(raw);
  const staged: string[] = [];
  const mapping = new Map<string, string>();
  const rollback = async () => {
    await Promise.all(staged.map(deleteImage));
  };
  try {
    for (const image of backup.images) {
      const [header, data] = image.data.split(',');
      const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
      const blob = await prepareImage(
        new Blob([bytes], { type: header.slice(5, header.indexOf(';')) }),
      );
      const id = await saveImage(blob);
      staged.push(id);
      mapping.set(image.id, id);
    }
    return {
      settings: {
        ...backup.settings,
        profiles: backup.settings.profiles.map((p) => ({
          ...p,
          appearance: {
            ...p.appearance,
            imageIds: p.appearance.imageIds.map((id) => mapping.get(id)!),
          },
        })),
      },
      rollback,
    };
  } catch (error) {
    await rollback();
    throw error;
  }
}
export function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  if (blob.size > 40 * 1024 * 1024)
    throw new Error('Backup exceeds 40 MB. Reduce stored photos before exporting.');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
