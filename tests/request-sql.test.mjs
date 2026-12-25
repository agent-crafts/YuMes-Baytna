import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import * as sql from '../src/server/modules/requests/infrastructure/request.sql.ts';
test('atomic state and tenant guards execute against real SQLite', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys = ON');
    for (const file of readdirSync('migrations').filter(x => x.endsWith('.sql')).sort()) db.exec(readFileSync('migrations/' + file, 'utf8'));
    for (const id of ['owner','buyer','other']) db.prepare('INSERT INTO user(id,name,email,email_verified,created_at,updated_at) VALUES (?,?,?,1,0,0)').run(id,id,id+'@test');
    db.exec("INSERT INTO family VALUES ('f','Home'),('g','Other'); INSERT INTO family_member VALUES ('1','f','owner','responsible'),('2','f','buyer','member'),('3','g','other','responsible')");
    const run = (statement, ...args) => Number(db.prepare(statement).run(...args).changes);
    assert.equal(run(sql.CREATE_REQUEST,'r','f','owner','Milk',2,'liter','f','owner'),1);
    assert.equal(run(sql.CLAIM_REQUEST,'other','r','f','f','other'),0);
    assert.equal(run(sql.CLAIM_REQUEST,'buyer','r','f','f','buyer'),1);
    assert.equal(run(sql.CLAIM_REQUEST,'owner','r','f','f','owner'),0);
    assert.equal(run(sql.PURCHASE_REQUEST,'owner','r','f','f','owner','owner'),0);
    assert.equal(run(sql.EDIT_REQUEST,'Tea',1,'pack','r','f','f','owner','owner'),0);
    assert.equal(run(sql.RELEASE_REQUEST,'r','f','f','buyer','buyer'),1);
    db.exec("UPDATE user SET is_active=0 WHERE id='buyer'");
    assert.equal(run(sql.CLAIM_REQUEST,'buyer','r','f','f','buyer'),0);
    assert.equal(run(sql.PURCHASE_REQUEST,'owner','r','f','f','owner','owner'),1);
    assert.equal(run(sql.DELETE_REQUEST,'r','f','f','owner','owner'),0);
    assert.equal(db.prepare(sql.LIST_REQUESTS).all('f','f','other').length,0);
    const row = db.prepare(sql.LIST_REQUESTS).get('f','f','owner');
    assert.equal(row.quantity,2); assert.equal(row.unit,'liter'); assert.ok(row.createdAt > 0);
    assert.deepEqual(db.prepare(sql.LIST_CATALOG).all('f','f','owner').map(x=>x.title),['Milk']);
    assert.equal(db.prepare(sql.LIST_CATALOG).all('f','f','other').length,0);
    assert.equal(row.status,'purchased'); assert.equal(row.claimedById,null); assert.equal(row.purchasedById,'owner');
    assert.throws(() => db.exec("UPDATE family_request SET purchased_by=NULL WHERE id='r'"));
  } finally { db.close(); }
});
