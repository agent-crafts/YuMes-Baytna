import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticateSession } from '../src/server/core/auth/application/authenticate-session.ts';

const identity = { id: 'u1', name: 'User', email: 'user@example.test' };
test('missing session never reads account state', async () => {
  assert.deepEqual(await authenticateSession(null, async () => { throw new Error('unexpected lookup'); }), { ok: false, error: 'unauthorized' });
});
test('missing or invalid account is unauthorized', async () => {
  for (const account of [undefined, { appRole: 'owner', isActive: true }]) {
    assert.deepEqual(await authenticateSession(identity, async () => account), { ok: false, error: 'unauthorized' });
  }
});
test('inactive account is forbidden', async () => {
  assert.deepEqual(await authenticateSession(identity, async () => ({ appRole: 'admin', isActive: false })), { ok: false, error: 'account_inactive' });
});
test('session authorization reads current account role on every call', async () => {
  let role = 'admin';
  const find = async id => { assert.equal(id, identity.id); return { appRole: role, isActive: true }; };
  assert.deepEqual(await authenticateSession(identity, find), { ok: true, user: { ...identity, appRole: 'admin', isActive: true } });
  role = 'user';
  assert.deepEqual(await authenticateSession(identity, find), { ok: true, user: { ...identity, appRole: 'user', isActive: true } });
});
