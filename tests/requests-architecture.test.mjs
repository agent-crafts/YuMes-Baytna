import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('request module boundaries', () => {
  const root = 'src/server/modules/requests/';
  for (const path of ['domain/request.ts','application/request.service.ts','application/request.repository.ts']) {
    assert.doesNotMatch(readFileSync(root+path,'utf8'), /from ["'][^"']*(?:hono|infrastructure|presentation|drizzle)/);
  }
  assert.doesNotMatch(readFileSync(root+'presentation/request.routes.ts','utf8'), /\.DB\.prepare/);
  assert.doesNotMatch(readFileSync('src/client/features/requests/pages/RequestsPage.tsx','utf8'), /\bfetch\(/);
});
