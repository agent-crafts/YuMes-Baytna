import { createHash } from 'node:crypto';
import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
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

// Give installed-app metadata real, content-addressed paths. Keep the original
// files available for older installed versions.
const icons = new Map();
for (const name of ['icon-192', 'icon-512', 'icon-maskable-512', 'apple-touch-icon']) {
  const path = '/icons/' + name + '.png';
  const bytes = await readFile(join(root, path));
  const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  const versioned = '/icons/' + name + '.' + digest + '.png';
  await copyFile(join(root, path), join(root, versioned));
  icons.set(path, versioned);
}

const swPath = join(root, 'sw.js');
let sw = await readFile(swPath, 'utf8');
if (!sw.includes('__BUILD_REVISION__')) throw new Error('Missing service worker revision marker');
sw = sw.replaceAll('__BUILD_REVISION__', revision);
for (const [path, versioned] of icons) sw = sw.replaceAll(path, versioned);
await writeFile(swPath, sw);

const manifestPath = join(root, 'manifest.webmanifest');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
for (const icon of manifest.icons) icon.src = icons.get(icon.src) || icon.src;
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

const htmlPath = join(root, 'index.html');
const html = await readFile(htmlPath, 'utf8');
// Fingerprint only installed app identity, independently of application code.
const brandingRevision = createHash('sha256').update(JSON.stringify({
  name: manifest.name,
  shortName: manifest.short_name,
  appleTitle: html.match(/<meta\s+name="apple-mobile-web-app-title"\s+content="([^"]*)"/)?.[1],
  icons: manifest.icons,
  appleIcon: icons.get('/icons/apple-touch-icon.png'),
})).digest('hex').slice(0, 16);
await writeFile(htmlPath, html
  .replace('/icons/apple-touch-icon.png', icons.get('/icons/apple-touch-icon.png'))
  .replace('</head>', `<meta name="baytna-build" content="${revision}">\n    <meta name="baytna-branding" content="${brandingRevision}">\n  </head>`));
await writeFile(join(root, 'pwa-version.json'), JSON.stringify({ revision, brandingRevision }) + '\n');
