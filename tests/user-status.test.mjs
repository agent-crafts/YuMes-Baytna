import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { INSERT_STATUS_AUDIT, UPDATE_USER_STATUS } from '../src/server/modules/users/infrastructure/user-status.sql.ts';
import { INSERT_ROLE_AUDIT } from '../src/server/modules/users/infrastructure/app-role.sql.ts';

test('inactive accounts cannot create sessions or administer users', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(`CREATE TABLE "user" (id TEXT PRIMARY KEY, updated_at INTEGER);
      CREATE TABLE "session" (id TEXT PRIMARY KEY, user_id TEXT);
      INSERT INTO "user" (id) VALUES ('admin'), ('member'), ('other');`);
    for (const migration of ['0003_app_roles.sql']) {
      db.exec(readFileSync(new URL('../migrations/' + migration, import.meta.url), 'utf8'));
    }
    db.exec(`UPDATE "user" SET app_role = 'admin' WHERE id = 'admin';
      INSERT INTO "session" VALUES ('s1', 'member');`);
    function change(auditId, actor, target, active) {
      db.exec('BEGIN');
      try {
        const audit = db.prepare(INSERT_STATUS_AUDIT).run(auditId, active, 123, target, actor, active);
        const update = db.prepare(UPDATE_USER_STATUS).run(active, 123, target, auditId);
        db.exec('COMMIT');
        return [Number(audit.changes), Number(update.changes)];
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    }
    assert.deepEqual(change('1', 'member', 'other', 0), [0, 0]);
    assert.deepEqual(change('2', 'admin', 'admin', 0), [0, 0]);
    assert.deepEqual(change('3', 'admin', 'member', 0), [1, 1]);
    assert.equal(db.prepare('SELECT count(*) AS n FROM "session"').get().n, 0);
    assert.throws(() => db.exec(`INSERT INTO "session" VALUES ('s2', 'member')`));
    assert.deepEqual(change('4', 'member', 'other', 0), [0, 0]);
    assert.equal(Number(db.prepare(INSERT_ROLE_AUDIT).run('5', 'admin', 123, 'other', 'member', 'admin').changes), 0);
    assert.deepEqual(change('6', 'admin', 'member', 1), [1, 1]);
    db.exec(`INSERT INTO "session" VALUES ('s3', 'member')`);
    assert.equal(db.prepare('SELECT count(*) AS n FROM user_status_audit').get().n, 2);
  } finally { db.close(); }
});
