import test from 'node:test';
import assert from 'node:assert/strict';
import { createUserAdminService } from '../src/server/modules/users/application/user-admin.service.ts';

test('user administration rejects self changes and unchanged state', async () => {
  const service = createUserAdminService({
    find: async () => ({ appRole: 'user', isActive: true }),
    changeRole: async () => { throw new Error('unexpected write'); },
    changeStatus: async () => { throw new Error('unexpected write'); },
  });
  assert.deepEqual(await service.updateUserRole('a', 'a', 'admin'), { ok: false, error: 'cannot_change_own_role' });
  assert.deepEqual(await service.updateUserStatus('a', 'b', true), { ok: false, error: 'status_unchanged' });
});

test('user administration maps successful and conflicting writes', async () => {
  const service = createUserAdminService({
    find: async () => ({ appRole: 'user', isActive: true }),
    changeRole: async () => true,
    changeStatus: async () => false,
  });
  assert.deepEqual(await service.updateUserRole('a', 'b', 'admin'), { ok: true, value: { id: 'b', appRole: 'admin' } });
  assert.deepEqual(await service.updateUserStatus('a', 'b', false), { ok: false, error: 'status_change_conflict' });
});
