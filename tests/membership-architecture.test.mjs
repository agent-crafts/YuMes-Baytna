import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../src/server/modules/memberships/', import.meta.url);
test('membership domain and application do not depend on persistence or HTTP', () => {
  for (const layer of ['domain', 'application']) {
    for (const file of readdirSync(new URL(layer + '/', root))) {
      const source = readFileSync(new URL(layer + '/' + file, root), 'utf8');
      assert.doesNotMatch(source, /from\s+['"][^'"]*(?:drizzle|hono|infrastructure|repository|\/db\/|\.schema)/);
    }
  }
});
