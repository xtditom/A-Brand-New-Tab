import { readFile, readdir, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const manifest = JSON.parse(await readFile('dist/manifest.json', 'utf8'));
assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.chrome_url_overrides.newtab, 'index.html');
assert.equal(manifest.version, JSON.parse(await readFile('package.json', 'utf8')).version);
for (const key of ['permissions', 'host_permissions', 'content_scripts'])
  assert(!manifest[key]?.length, `Unexpected ${key}`);
assert.deepEqual(manifest.optional_permissions, ['geolocation']);
const hosts = [
  'api.open-meteo.com',
  'geocoding-api.open-meteo.com',
  'en.wikipedia.org',
  'commons.wikimedia.org',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
];
assert.deepEqual(
  manifest.optional_host_permissions,
  hosts.map((host) => `https://${host}/*`),
);
assert(
  manifest.content_security_policy.extension_pages.includes(
    `connect-src ${hosts.map((host) => `https://${host}`).join(' ')};`,
  ),
);
assert(!manifest.background, 'No background execution is needed.');
const csp = manifest.content_security_policy.extension_pages;
for (const directive of ["script-src 'self'", "object-src 'none'", "base-uri 'none'"])
  assert(csp.includes(directive));
assert(!csp.includes('unsafe-eval'));
for (const path of Object.values(manifest.icons)) assert((await stat(`dist/${path}`)).size > 0);
const html = await readFile('dist/index.html', 'utf8');
assert(!/<script[^>]*src=["']https?:/i.test(html));
assert(!/<script(?![^>]*src=)[^>]*>/i.test(html));
let total = 0;
const entryFiles = [...html.matchAll(/<script[^>]*src="\.\/assets\/([^"]+)"/g)].map((m) => m[1]);
const startupFiles = new Set();
async function traceStaticImports(file) {
  if (startupFiles.has(file)) return;
  startupFiles.add(file);
  const source = await readFile(`dist/assets/${file}`, 'utf8');
  for (const match of source.matchAll(
    /(?:import|export)\s*(?:[^;"']*?\s*from\s*)?["']\.\/([^"']+\.js)["']/g,
  ))
    await traceStaticImports(match[1]);
}
for (const file of entryFiles) await traceStaticImports(file);
assert(startupFiles.size > 0, 'Startup dependency graph not found.');
let entry = 0;
for (const file of await readdir('dist/assets')) {
  if (file.endsWith('.map')) throw new Error('Release contains a source map.');
  if (!file.endsWith('.js')) continue;
  const code = await readFile(`dist/assets/${file}`);
  assert(!/\beval\s*\(|new Function\s*\(/.test(code.toString()), `Dynamic code in ${file}`);
  const size = gzipSync(code).length;
  total += size;
  if (startupFiles.has(file)) entry += size;
}
assert(entry < 70 * 1024, `Startup JS exceeds 70 KiB gzip: ${entry}`);
assert(total < 160 * 1024, `Total JS exceeds 160 KiB gzip: ${total}`);
console.log(
  `MV3, CSP, icons and budgets passed. Startup JS (${startupFiles.size} files): ${(entry / 1024).toFixed(1)} KiB gzip; all JS: ${(total / 1024).toFixed(1)} KiB gzip.`,
);
