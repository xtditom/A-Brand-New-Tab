import { z } from 'zod';
import type { Appearance } from '../schema';
import { requestBlob, requestJson, allowedEndpoint } from './transport';
import { cached, latestCached } from './cache';
import { prepareImage } from '../images';
export const landscapes = [
  'Fronalpstock big.jpg',
  'Winter in Tatry Mountains - Poland.jpg',
  'Mountains in snow, Mountain lake, Chola Valley, Nepal, Himalayas.jpg',
] as const;
export function wallpaperSlot(value: Appearance['wallpaper'], now = Date.now()) {
  const offset =
    value.rotation === 'off'
      ? 0
      : Math.floor(now / (value.rotation === 'daily' ? 86400000 : 3600000));
  return (value.index + offset) % landscapes.length;
}
export function changeWallpaperRotation(
  value: Appearance['wallpaper'],
  rotation: Appearance['wallpaper']['rotation'],
  now = Date.now(),
) {
  return {
    rotation,
    index:
      (wallpaperSlot(value, now) - wallpaperSlot({ rotation, index: 0 }, now) + landscapes.length) %
      landscapes.length,
  };
}
const metadata = z.record(z.string(), z.object({ value: z.union([z.string(), z.number()]) }));
const responseSchema = z.object({
  query: z.object({
    pages: z
      .array(
        z.object({
          title: z.string().max(200),
          imageinfo: z
            .array(
              z.object({
                thumburl: z.string().max(2048),
                descriptionurl: z.string().max(2048),
                width: z.number().positive(),
                height: z.number().positive(),
                extmetadata: metadata,
              }),
            )
            .min(1)
            .max(1),
        }),
      )
      .length(1),
  }),
});
function sourceUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.origin === 'https://commons.wikimedia.org' &&
      url.pathname.startsWith('/wiki/File:') &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
function supportedLicense(value: string) {
  try {
    const url = new URL(value);
    return (
      url.origin === 'https://creativecommons.org' &&
      /^\/licenses\/(by|by-sa)\/(2\.0|2\.5|3\.0|4\.0)\/?$/.test(url.pathname) &&
      !url.search &&
      !url.hash &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
const creditSchema = z.object({
  title: z.string().min(1).max(200),
  artist: z.string().min(1).max(500),
  source: z.string().max(2048).refine(sourceUrl),
  license: z.string().regex(/^CC BY(?:-SA)? (2\.0|2\.5|3\.0|4\.0)$/),
  licenseUrl: z.string().max(200).refine(supportedLicense),
});
const savedWallpaperSchema = z.object({
  credit: creditSchema,
  blob: z
    .instanceof(Blob)
    .refine(
      (blob) =>
        blob.size <= 512 * 1024 && ['image/webp', 'image/png', 'image/jpeg'].includes(blob.type),
    ),
});
export type Credit = z.infer<typeof creditSchema>;
// Metadata is converted to text without putting provider HTML into a DOM parser.
export function plainMetadata(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (match, code: string) => {
      if (code.startsWith('#')) {
        const number =
          code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
        return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : '';
      }
      return (
        ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' } as Record<string, string>)[
          code.toLowerCase()
        ] || match
      );
    })
    .replace(/\s+/g, ' ')
    .trim();
}
export function parseWallpaper(value: unknown): { url: string; credit: Credit } {
  const parsed = responseSchema.safeParse(value);
  if (!parsed.success)
    throw new Error(
      'Wallpaper metadata is unavailable. Choose the next landscape in Online settings.',
    );
  const page = parsed.data.query.pages[0];
  const info = page.imageinfo[0];
  const field = (key: string) => plainMetadata(String(info.extmetadata[key]?.value || ''));
  const rawLicense = field('LicenseUrl').replace(/^http:/, 'https:');
  if (!supportedLicense(rawLicense)) throw new Error('Wallpaper license is not supported.');
  const licenseUrl = new URL(rawLicense);
  if (field('Restrictions')) throw new Error('Wallpaper has additional restrictions.');
  const artist = field('Attribution') || field('Artist');
  if (!artist || artist.length > 500)
    throw new Error('Wallpaper attribution is missing or too long.');
  const source = new URL(info.descriptionurl);
  if (!sourceUrl(source.href)) throw new Error('Invalid wallpaper source.');
  const url = new URL(info.thumburl);
  url.search = '';
  url.hash = '';
  if (
    !allowedEndpoint('wallpaper', url.href) ||
    !['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname) ||
    info.width < info.height
  )
    throw new Error('Wallpaper image is not supported.');
  const license = `CC ${licenseUrl.pathname.includes('/by-sa/') ? 'BY-SA' : 'BY'} ${licenseUrl.pathname.split('/')[3]}`;
  return {
    url: url.href,
    credit: {
      title: page.title.replace(/^File:/, ''),
      artist,
      source: source.href,
      license,
      licenseUrl: licenseUrl.href,
    },
  };
}
export async function getWallpaper(index: number, signal: AbortSignal) {
  const title = landscapes[index % landscapes.length];
  const validate = (value: unknown) => savedWallpaperSchema.parse(value);
  try {
    return await cached(
      'wallpaper',
      title,
      7 * 86400000,
      30 * 86400000,
      async () => {
        const url = new URL('https://commons.wikimedia.org/w/api.php');
        url.search = new URLSearchParams({
          action: 'query',
          titles: `File:${title}`,
          prop: 'imageinfo',
          iiprop: 'url|extmetadata|size',
          iiurlwidth: '1920',
          format: 'json',
          formatversion: '2',
          origin: '*',
        }).toString();
        const item = parseWallpaper(await requestJson('wallpaper', url.href, signal));
        const blob = await prepareImage(
          await requestBlob('wallpaper', item.url, signal, 5 * 1024 * 1024),
        );
        return { credit: item.credit, blob };
      },
      signal,
      validate,
    );
  } catch (error) {
    const previous = await latestCached('wallpaper', 30 * 86400000, signal, validate);
    if (previous) return previous;
    throw error;
  }
}
