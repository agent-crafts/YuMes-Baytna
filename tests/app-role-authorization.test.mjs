import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { INSERT_ROLE_AUDIT, UPDATE_APP_ROLE } from '../src/server/modules/users/infrastructure/app-role.sql.ts';

test('role writes require a current admin, reject self changes, and record changes', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(`CREATE TABLE "user" (id TEXT PRIMARY KEY, updated_at INTEGER);
      CREATE TABLE "session" (id TEXT PRIMARY KEY, user_id TEXT);
      INSERT INTO "user" (id) VALUES ('a'), ('b'), ('c');`);
    db.exec(readFileSync(new URL('../migrations/0003_app_roles.sql', import.meta.url), 'utf8'));
    db.exec(`UPDATE "user" SET app_role = 'admin' WHERE id = 'a'`);
    function change(auditId, actor, target, role) {
      db.exec('BEGIN');
      try {
        const audit = db.prepare(INSERT_ROLE_AUDIT).run(auditId, role, 123, target, actor, role);
        const update = db.prepare(UPDATE_APP_ROLE).run(role, 123, target, auditId);
        db.exec('COMMIT');
        return [Number(audit.changes), Number(update.changes)];
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    }
    assert.deepEqual(change('1', 'b', 'c', 'admin'), [0, 0]);
    assert.deepEqual(change('2', 'a', 'a', 'user'), [0, 0]);
    assert.deepEqual(change('3', 'a', 'b', 'admin'), [1, 1]);
    assert.deepEqual(change('4', 'b', 'a', 'user'), [1, 1]);
    assert.deepEqual(change('5', 'a', 'c', 'admin'), [0, 0]);
    assert.equal(db.prepare('SELECT count(*) AS n FROM app_role_audit').get().n, 2);
    assert.equal(db.prepare('SELECT app_role FROM "user" WHERE id = ?').get('c').app_role, 'user');
  } finally { db.close(); }
});
