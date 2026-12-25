import test from 'node:test';
import assert from 'node:assert/strict';
import { canPerform, normalizeTitle } from '../src/server/modules/requests/domain/request.ts';
test('request lifecycle and ownership', () => {
  const open = { status: 'open', requestedById: 'owner', claimedById: null };
  const claimed = { ...open, status: 'claimed', claimedById: 'buyer' };
  const purchased = { ...claimed, status: 'purchased' };
  for (const action of ['edit', 'delete', 'claim', 'release', 'purchase']) assert.equal(canPerform(purchased, 'buyer', action), false);
  assert.equal(canPerform(open, 'owner', 'edit'), true);
  assert.equal(canPerform(open, 'buyer', 'delete'), false);
  assert.equal(canPerform(open, 'buyer', 'purchase'), true);
  assert.equal(canPerform(claimed, 'owner', 'edit'), false);
  assert.equal(canPerform(claimed, 'owner', 'purchase'), false);
  assert.equal(canPerform(claimed, 'buyer', 'purchase'), true);
  assert.equal(canPerform(claimed, 'buyer', 'release'), true);
  assert.equal(canPerform(claimed, 'owner', 'release'), false);
  assert.equal(canPerform(claimed, 'owner', 'claim'), false);
});
test('request titles are trimmed and bounded', () => {
  assert.equal(normalizeTitle(' Milk '), 'Milk');
  for (const value of [null, 1, 'x', ' '.repeat(5), 'x'.repeat(161)]) assert.equal(normalizeTitle(value), null);
});
