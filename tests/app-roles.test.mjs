import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { isAppRole } from '../src/shared/app-role.ts';

test('only application roles are accepted', () => {
  assert.equal(isAppRole('admin'), true);
  assert.equal(isAppRole('user'), true);
  for (const value of ['parent', 'member', '', null, 'ADMIN']) {
    assert.equal(isAppRole(value), false);
  }
});

test('migration defaults existing and new users and constrains roles', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('CREATE TABLE "user" (id TEXT PRIMARY KEY); CREATE TABLE "session" (id TEXT PRIMARY KEY, user_id TEXT); INSERT INTO "user" VALUES (\'existing\');');
    db.exec(readFileSync(new URL('../migrations/0003_app_roles.sql', import.meta.url), 'utf8'));
    db.exec('INSERT INTO "user" (id) VALUES (\'new\');');
    const rows = db.prepare('SELECT app_role FROM "user" ORDER BY id').all();
    assert.deepEqual(rows.map(row => row.app_role), ['user', 'user']);
    assert.throws(() => db.exec('UPDATE "user" SET app_role = \'parent\''));
    db.exec('UPDATE "user" SET app_role = \'admin\' WHERE id = \'existing\'');
    assert.equal(db.prepare('SELECT app_role FROM "user" WHERE id = ?').get('existing').app_role, 'admin');
  } finally { db.close(); }
});
