import { z } from 'zod';
import { requestJson } from './transport';
import { assertConnected } from './connections';
const responseSchema = z.tuple([
  z.string().max(100),
  z.array(z.string().min(1).max(200)).max(5),
  z.array(z.string()).max(5),
  z.array(z.string()).max(5),
]);
const memory = new Map<string, { at: number; titles: string[] }>();
export function suggestible(query: string) {
  return query.trim().length >= 2 && query.length <= 100 && !/[@:/?=\\]|\b\d{6,}\b/.test(query);
}
export function clearSuggestions() {
  memory.clear();
}
export async function suggest(query: string, signal: AbortSignal): Promise<string[]> {
  if (!suggestible(query)) return [];
  await assertConnected('suggestions');
  signal.throwIfAborted();
  const hit = memory.get(query);
  if (hit && Date.now() - hit.at < 300000) return hit.titles;
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'opensearch',
    search: query.trim(),
    limit: '5',
    namespace: '0',
    format: 'json',
    origin: '*',
  }).toString();
  const [, titles] = responseSchema.parse(await requestJson('suggestions', url.href, signal));
  await assertConnected('suggestions');
  signal.throwIfAborted();
  if (memory.size >= 20) memory.delete(memory.keys().next().value!);
  memory.set(query, { at: Date.now(), titles });
  return titles;
}
