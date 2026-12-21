import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');

function worker() {
  const handlers = new Map();
  const cached = new Response('offline page');
  const context = {
    URL, Response,
    self: {
      location: { origin: 'https://example.test' },
      clients: { claim: async () => {} },
      addEventListener: (name, handler) => handlers.set(name, handler),
    },
    caches: {
      open: async () => ({ addAll: async () => {} }),
      keys: async () => [],
      delete: async () => true,
      match: async () => cached.clone(),
    },
    fetch: async () => { throw new Error('offline'); },
  };
  vm.runInNewContext(source, context);
  return {
    async fetch(path, mode = 'navigate', method = 'GET') {
      let response;
      handlers.get('fetch')({
        request: { url: new URL(path, context.self.location.origin).href, mode, method },
        respondWith: (value) => { response = value; },
      });
      return response ? await response : undefined;
    },
  };
}

test('offline navigation returns the public reconnect page', async () => {
  assert.equal(await (await worker().fetch('/profile')).text(), 'offline page');
});

test('API, OAuth, mutations and external requests are never intercepted', async () => {
  const sw = worker();
  assert.equal(await sw.fetch('/api/profile/families', 'cors'), undefined);
  assert.equal(await sw.fetch('/api/auth/callback/google'), undefined);
  assert.equal(await sw.fetch('/', 'navigate', 'POST'), undefined);
  assert.equal(await sw.fetch('https://accounts.google.com/'), undefined);
});

test('only explicit public icons use the asset cache', async () => {
  const sw = worker();
  assert.equal(await (await sw.fetch('/icons/icon-192.png', 'no-cors')).text(), 'offline page');
  assert.equal(await (await sw.fetch('/icons/icon-maskable-512.png', 'no-cors')).text(), 'offline page');
  assert.equal(await sw.fetch('/assets/app.js', 'cors'), undefined);
});
