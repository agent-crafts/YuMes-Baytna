import test from 'node:test';
import assert from 'node:assert/strict';
import { deleteFamilyWithRetry } from '../src/server/modules/families/application/family-management.service.ts';
test('successful deletion does not retry', async () => {
  assert.equal(await deleteFamilyWithRetry({ delete: async (f, u) => { assert.equal(f, 'f'); assert.equal(u, 'u'); return true; }, exists: async () => { throw new Error('unexpected lookup'); } }, 'f', 'u'), true);
});
test('deletion retries once if family still exists', async () => {
  let calls = 0;
  assert.equal(await deleteFamilyWithRetry({ delete: async () => ++calls === 2, exists: async () => true }, 'f', 'u'), true);
  assert.equal(calls, 2);
});
test('persistent conflict is rejected', async () => {
  assert.equal(await deleteFamilyWithRetry({ delete: async () => false, exists: async () => true }, 'f', 'u'), false);
});
test('already deleted family is idempotent', async () => {
  assert.equal(await deleteFamilyWithRetry({ delete: async () => false, exists: async () => false }, 'f', 'u'), true);
});
