import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../src/server/modules/families/', import.meta.url);
test('family application and domain remain independent of HTTP and persistence', () => {
  for (const layer of ['application', 'domain']) {
    for (const file of readdirSync(new URL(layer + '/', root))) {
      assert.doesNotMatch(readFileSync(new URL(layer + '/' + file, root), 'utf8'), /from\s+['"][^'"]*(?:hono|drizzle|infrastructure|\/db\/|\.schema)/);
    }
  }
});
