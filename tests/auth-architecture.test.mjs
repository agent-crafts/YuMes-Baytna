import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../src/', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
test('authentication application is independent of provider and HTTP', () => {
  for (const file of readdirSync(new URL('server/core/auth/application/', root))) {
    assert.doesNotMatch(read('server/core/auth/application/' + file), /from\s+['"][^'"]*(?:better-auth|hono|drizzle|infrastructure|\/db\/)/);
  }
});
test('authentication UI does not instantiate provider clients', () => {
  for (const file of ['AuthGate.tsx', ...readdirSync(new URL('client/auth/components/', root)).map(f => 'components/' + f)]) {
    assert.doesNotMatch(read('client/auth/' + file), /better-auth|createAuthClient|\.signIn\.social|\bfetch\s*\(/);
  }
});
