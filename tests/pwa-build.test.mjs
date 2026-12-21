import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, resolve } from 'node:path';

const run = promisify(execFile);
const script = resolve('scripts/finalize-pwa.mjs');

test('build publishes matching release, worker and icon revisions', async () => {
  const dir = await mkdtemp(join(process.cwd(), '.pwa-test-'));
  try {
    const root = join(dir, 'dist/client');
    await mkdir(join(root, 'icons'), { recursive: true });
    await Promise.all([
      writeFile(join(root, 'sw.js'), "const CACHE = '__BUILD_REVISION__';"),
      writeFile(join(root, 'index.html'), '<head><link href="/icons/apple-touch-icon.png"></head>'),
      writeFile(join(root, 'manifest.webmanifest'), JSON.stringify({ icons: [{ src: '/icons/icon-192.png' }, { src: '/icons/icon-maskable-512.png', purpose: 'maskable' }] })),
      writeFile(join(root, 'icons/icon-192.png'), 'icon'),
      writeFile(join(root, 'icons/icon-512.png'), 'large'),
      writeFile(join(root, 'icons/icon-maskable-512.png'), 'maskable'),
      writeFile(join(root, 'icons/apple-touch-icon.png'), 'apple'),
    ]);
    await run(process.execPath, [script], { cwd: dir });
    const { revision, brandingRevision } = JSON.parse(await readFile(join(root, 'pwa-version.json'), 'utf8'));
    assert.match(revision, /^[a-f0-9]{16}$/);
    assert.match(brandingRevision, /^[a-f0-9]{16}$/);
    assert.ok((await readFile(join(root, 'index.html'), 'utf8')).includes(brandingRevision));
    assert.ok((await readFile(join(root, 'sw.js'), 'utf8')).includes(revision));
    assert.ok((await readFile(join(root, 'index.html'), 'utf8')).includes(revision));
    const manifest = JSON.parse(await readFile(join(root, 'manifest.webmanifest'), 'utf8'));
    assert.match(manifest.icons[0].src, /icon-192\.[a-f0-9]{12}\.png$/);
    assert.equal(await readFile(join(root, manifest.icons[0].src), 'utf8'), 'icon');
    assert.match(manifest.icons[1].src, /icon-maskable-512\.[a-f0-9]{12}\.png$/);
    assert.equal(await readFile(join(root, manifest.icons[1].src), 'utf8'), 'maskable');
    assert.match(await readFile(join(root, 'index.html'), 'utf8'), /apple-touch-icon\.[a-f0-9]{12}\.png/);
    // Rebuild from fresh inputs with the same branding and a changed client asset.
    const rebuild = async (name, apple = 'apple') => {
      await writeFile(join(root, 'sw.js'), "const CACHE = '__BUILD_REVISION__';");
      await writeFile(join(root, 'index.html'), '<head><link href="/icons/apple-touch-icon.png"></head>');
      await writeFile(join(root, 'manifest.webmanifest'), JSON.stringify({ name, icons: [{ src: '/icons/icon-192.png' }, { src: '/icons/icon-maskable-512.png', purpose: 'maskable' }] }));
      await writeFile(join(root, 'icons/apple-touch-icon.png'), apple);
      await run(process.execPath, [script], { cwd: dir });
      return JSON.parse(await readFile(join(root, 'pwa-version.json'), 'utf8'));
    };
    await writeFile(join(root, 'app.js'), 'new code');
    const codeUpdate = await rebuild(undefined);
    assert.notEqual(codeUpdate.revision, revision);
    assert.equal(codeUpdate.brandingRevision, brandingRevision);
    const nameUpdate = await rebuild('YuMes Baytna');
    assert.notEqual(nameUpdate.brandingRevision, brandingRevision);
    const iconUpdate = await rebuild('YuMes Baytna', 'new apple icon');
    assert.notEqual(iconUpdate.brandingRevision, nameUpdate.brandingRevision);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
