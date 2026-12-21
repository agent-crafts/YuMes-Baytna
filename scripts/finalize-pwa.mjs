import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = 'dist/client';
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map(entry =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]));
  return nested.flat().sort();
}
const hash = createHash('sha256');
for (const file of await files(root)) {
  if (file.endsWith('/.assetsignore')) continue;
  hash.update(relative(root, file)).update('\0').update(await readFile(file)).update('\0');
}
const revision = hash.digest('hex').slice(0, 16);
const swPath = join(root, 'sw.js');
const sw = await readFile(swPath, 'utf8');
if (!sw.includes('__BUILD_REVISION__')) throw new Error('Missing service worker revision marker');
await writeFile(swPath, sw.replaceAll('__BUILD_REVISION__', revision));

const manifestPath = join(root, 'manifest.webmanifest');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
for (const icon of manifest.icons) {
  const bytes = await readFile(join(root, icon.src));
  const iconHash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  icon.src += '?v=' + iconHash;
}
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
const applePath = join(root, 'icons/apple-touch-icon.png');
const appleHash = createHash('sha256').update(await readFile(applePath)).digest('hex').slice(0, 12);
const htmlPath = join(root, 'index.html');
const html = await readFile(htmlPath, 'utf8');
await writeFile(htmlPath, html
  .replace('/icons/apple-touch-icon.png', '/icons/apple-touch-icon.png?v=' + appleHash)
  .replace('</head>', `<meta name="baytna-build" content="${revision}">\n  </head>`));
await writeFile(join(root, 'pwa-version.json'), JSON.stringify({ revision }) + '\n');
