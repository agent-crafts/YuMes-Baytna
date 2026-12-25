import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../src/', import.meta.url);
function files(path) {
  const dir = new URL(path + '/', root);
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? files(path + '/' + entry.name) :
      /\.tsx?$/.test(entry.name) ? [path + '/' + entry.name] : []);
}
function imports(source) {
  return [...source.matchAll(/(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g)].map(match => match[1]);
}
test('users domain and application do not depend on delivery or persistence', () => {
  for (const layer of ['domain', 'application']) {
    for (const file of files('server/modules/users/' + layer)) {
      for (const specifier of imports(readFileSync(new URL(file, root), 'utf8'))) {
        assert.doesNotMatch(specifier, /(?:infrastructure|presentation|core\/db|hono|drizzle|cloudflare|\/env)/, file);
        if (layer === 'domain') assert.doesNotMatch(specifier, /application/, file);
      }
    }
  }
});
test('users presentation does not directly access persistence', () => {
  for (const file of files('server/modules/users/presentation')) {
    const source = readFileSync(new URL(file, root), 'utf8');
    for (const specifier of imports(source)) assert.doesNotMatch(specifier, /(?:\.repository|\.sql|drizzle|core\/db)/, file);
    assert.doesNotMatch(source, /\.prepare\s*\(/, file);
  }
});
test('users UI delegates network requests to its API layer', () => {
  for (const file of files('client/features/users').filter(file => !file.includes('/api/'))) {
    assert.doesNotMatch(readFileSync(new URL(file, root), 'utf8'), /\bfetch\s*\(/, file);
  }
});
