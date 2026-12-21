import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
function setup() {
  const handlers = new Map();
  const deleted = [];
  let skipped = 0;
  let claimed = 0;
  const self = {
    addEventListener: (name, handler) => handlers.set(name, handler),
    skipWaiting: async () => { skipped++; },
    clients: { claim: async () => { claimed++; } },
  };
  const caches = {
    open: async () => ({ addAll: async () => {} }),
    keys: async () => ['unrelated-cache', 'yumes-baytna-offline-old', 'yumes-baytna-offline-__BUILD_REVISION__'],
    delete: async key => { deleted.push(key); },
  };
  vm.runInNewContext(source, { self, caches, Request });
  return {
    async dispatch(name, data) {
      let work;
      handlers.get(name)({ data, waitUntil: promise => { work = promise; } });
      await work;
    },
    result: () => ({ skipped, claimed, deleted }),
  };
}

test('a new worker waits for explicit update consent', async () => {
  const sw = setup();
  await sw.dispatch('message', { type: 'OTHER' });
  assert.equal(sw.result().skipped, 0);
  await sw.dispatch('message', { type: 'SKIP_WAITING' });
  assert.equal(sw.result().skipped, 1);
});

test('activation removes only old Baytna caches', async () => {
  const sw = setup();
  await sw.dispatch('activate');
  assert.deepEqual(sw.result().deleted, ['yumes-baytna-offline-old']);
  assert.equal(sw.result().claimed, 1);
});
