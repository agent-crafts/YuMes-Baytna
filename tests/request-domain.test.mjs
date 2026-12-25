import test from 'node:test';
import assert from 'node:assert/strict';
import { canPerform, normalizeTitle, normalizeInput } from '../src/server/modules/requests/domain/request.ts';
test('request lifecycle and ownership', () => {
  const open = { status: 'open', requestedById: 'owner' };
  const purchased = { ...open, status: 'purchased' };
  for (const action of ['edit', 'delete', 'purchase']) assert.equal(canPerform(purchased, 'buyer', action), false);
  assert.equal(canPerform(open, 'owner', 'edit'), true);
  assert.equal(canPerform(open, 'owner', 'delete'), true);
  assert.equal(canPerform(open, 'buyer', 'edit'), false);
  assert.equal(canPerform(open, 'buyer', 'delete'), false);
  assert.equal(canPerform(open, 'buyer', 'purchase'), true);
});
test('request titles are trimmed and bounded', () => {
  assert.equal(normalizeTitle(' Milk '), 'Milk');
  for (const value of [null, 1, 'x', ' '.repeat(5), 'x'.repeat(161)]) assert.equal(normalizeTitle(value), null);
});

test('sack is a supported request unit', () => {
  assert.deepEqual(normalizeInput({ itemId: 'rice', title: 'Rice', quantity: 2, unit: 'sack' }), { itemId: 'rice', title: 'Rice', quantity: 2, unit: 'sack' });
});

test('request requires an item identifier', () => {
  assert.equal(normalizeInput({ title: 'Rice', quantity: 2, unit: 'sack' }), null);
});
