import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeMembership } from '../src/server/modules/memberships/application/membership.service.ts';

test('missing family identifier does not query memberships', async () => {
  assert.deepEqual(await authorizeMembership(undefined, 'u', async () => { throw new Error('unexpected lookup'); }), { ok: false, error: 'family_id_required' });
});
test('nonmembers and invalid roles are forbidden', async () => {
  for (const record of [undefined, { role: 'admin' }]) {
    assert.deepEqual(await authorizeMembership('f', 'u', async () => record), { ok: false, error: 'forbidden' });
  }
});
test('membership authorization is scoped to both family and user', async () => {
  const find = async (family, user) => family === 'f1' && user === 'u1' ? { role: 'responsible' } : undefined;
  assert.deepEqual(await authorizeMembership('f1', 'u1', find), { ok: true, tenant: { familyId: 'f1', role: 'responsible' } });
  assert.deepEqual(await authorizeMembership('f2', 'u1', find), { ok: false, error: 'forbidden' });
  assert.deepEqual(await authorizeMembership('f1', 'u2', find), { ok: false, error: 'forbidden' });
});
test('ordinary members retain their role', async () => {
  assert.deepEqual(await authorizeMembership('f', 'u', async () => ({ role: 'member' })), { ok: true, tenant: { familyId: 'f', role: 'member' } });
});
