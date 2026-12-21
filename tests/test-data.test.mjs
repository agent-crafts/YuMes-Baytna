import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('local fixtures can be seeded repeatedly and removed without deleting other users', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys = ON');
    for (const file of ['0001_identity.sql', '0002_family_memberships.sql', '0003_app_roles.sql']) {
      db.exec(read('migrations/' + file));
    }
    db.exec(`INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
      VALUES ('real-user', 'Real user', 'real@example.org', 1, 1, 1)`);
    const seed = read('scripts/testing/seed-users.sql');
    db.exec(seed);
    db.exec(seed);
    const count = sql => db.prepare(sql).get().n;
    assert.equal(count('SELECT count(*) AS n FROM "user"'), 21);
    assert.equal(count("SELECT count(*) AS n FROM \"user\" WHERE app_role = 'admin'"), 3);
    assert.equal(count('SELECT count(*) AS n FROM "user" WHERE is_active = 0'), 4);
    assert.equal(count('SELECT count(*) AS n FROM family_member'), 12);
    db.exec(read('scripts/testing/reset-users.sql'));
    assert.equal(count('SELECT count(*) AS n FROM "user"'), 1);
    assert.equal(count('SELECT count(*) AS n FROM family'), 0);
    assert.equal(count('SELECT count(*) AS n FROM family_member'), 0);
  } finally { db.close(); }
});
