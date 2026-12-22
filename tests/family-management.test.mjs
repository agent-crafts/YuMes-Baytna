import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  CREATE_FAMILY,
  CREATE_PARENT,
  RENAME_FAMILY,
  DELETE_FAMILY,
  ADD_MEMBER,
  CHANGE_MEMBER_ROLE,
  REMOVE_MEMBER,
} from "../src/server/modules/families/family.sql.ts";

function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const file of [
    "0001_identity.sql",
    "0002_family_memberships.sql",
    "0003_app_roles.sql",
  ]) {
    db.exec(
      readFileSync(new URL("../migrations/" + file, import.meta.url), "utf8"),
    );
  }
  const insert = db.prepare(
    'INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at, is_active) VALUES (?, ?, ?, ?, 1, 1, ?)',
  );
  for (const [id, verified, active] of [
    ["alice", 1, 1],
    ["bob", 1, 1],
    ["carol", 1, 1],
    ["inactive", 1, 0],
    ["unverified", 0, 1],
  ])
    insert.run(id, id, id + "@example.com", verified, active);
  return db;
}

test("family creation and parent management are scoped to the family", () => {
  const db = setup();
  const run = (sql, ...args) => Number(db.prepare(sql).run(...args).changes);
  try {
    db.exec("BEGIN");
    assert.equal(run(CREATE_FAMILY, "f1", "Home", "alice"), 1);
    assert.equal(run(CREATE_PARENT, "m1", "alice", "f1"), 1);
    db.exec("COMMIT");
    run(CREATE_FAMILY, "f2", "Other", "bob");
    run(CREATE_PARENT, "m2", "bob", "f2");
    assert.equal(run(CREATE_FAMILY, "f3", "Inactive", "inactive"), 0);
    assert.equal(run(RENAME_FAMILY, "Changed", "f1", "f1", "bob"), 0);
    assert.equal(run(RENAME_FAMILY, "Changed", "f1", "f1", "alice"), 1);
    const add = (id, email, actor = "alice") =>
      run(ADD_MEMBER, id, "f1", "member", email, "f1", actor, "f1");
    assert.equal(add("m3", "CAROL@example.com"), 1);
    assert.equal(add("m4", "carol@example.com"), 0);
    assert.equal(add("m5", "inactive@example.com"), 0);
    assert.equal(add("m6", "unverified@example.com"), 0);
    assert.equal(add("m7", "bob@example.com", "carol"), 0);
    assert.equal(
      run(
        CHANGE_MEMBER_ROLE,
        "responsible",
        "f1",
        "carol",
        "responsible",
        "f1",
        "alice",
        "f1",
      ),
      1,
    );
    assert.equal(run(REMOVE_MEMBER, "f1", "alice", "f1", "carol", "f1"), 1);
    assert.equal(run(REMOVE_MEMBER, "f1", "carol", "f1", "carol", "f1"), 0);
    assert.equal(
      run(
        CHANGE_MEMBER_ROLE,
        "member",
        "f1",
        "carol",
        "member",
        "f1",
        "carol",
        "f1",
      ),
      0,
    );
    assert.equal(run(REMOVE_MEMBER, "f2", "bob", "f2", "carol", "f2"), 0);
    assert.equal(run(RENAME_FAMILY, "Denied", "f2", "f2", "carol"), 0);
    db.prepare('UPDATE "user" SET is_active = 0 WHERE id = ?').run("carol");
    assert.equal(run(RENAME_FAMILY, "Denied", "f1", "f1", "carol"), 0);
  } finally {
    db.close();
  }
});

test("family deletion is parent-only and preserves accounts and other families", () => {
  const db = setup();
  const run = (sql, ...args) => Number(db.prepare(sql).run(...args).changes);
  try {
    run(CREATE_FAMILY, "f1", "Home", "alice");
    run(CREATE_PARENT, "m1", "alice", "f1");
    run(CREATE_FAMILY, "f2", "Other", "bob");
    run(CREATE_PARENT, "m2", "bob", "f2");
    run(
      ADD_MEMBER,
      "m3",
      "f1",
      "member",
      "bob@example.com",
      "f1",
      "alice",
      "f1",
    );
    run(
      ADD_MEMBER,
      "m4",
      "f2",
      "member",
      "alice@example.com",
      "f2",
      "bob",
      "f2",
    );

    assert.equal(run(DELETE_FAMILY, "f1", "f1", "bob"), 0);
    assert.equal(run(DELETE_FAMILY, "f2", "f2", "alice"), 0);
    assert.equal(run(DELETE_FAMILY, "f1", "f1", "carol"), 0);
    db.prepare('UPDATE "user" SET is_active = 0 WHERE id = ?').run("alice");
    assert.equal(run(DELETE_FAMILY, "f1", "f1", "alice"), 0);
    db.prepare('UPDATE "user" SET is_active = 1 WHERE id = ?').run("alice");

    assert.equal(run(DELETE_FAMILY, "f1", "f1", "alice"), 1);
    assert.equal(run(DELETE_FAMILY, "f1", "f1", "alice"), 0);
    assert.equal(
      db
        .prepare("SELECT count(*) AS count FROM family WHERE id = ?")
        .get("f1").count,
      0,
    );
    assert.equal(
      db
        .prepare("SELECT count(*) AS count FROM family_member WHERE family_id = ?")
        .get("f1").count,
      0,
    );
    assert.equal(
      db
        .prepare("SELECT count(*) AS count FROM family_member WHERE family_id = ?")
        .get("f2").count,
      2,
    );
    assert.equal(
      db.prepare('SELECT count(*) AS count FROM "user"').get().count,
      5,
    );
  } finally {
    db.close();
  }
});
