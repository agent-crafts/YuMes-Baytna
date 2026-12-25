import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequestService } from '../src/server/modules/requests/application/request.service.ts';
test('invalid titles never reach persistence and conflicts propagate', async () => {
  const calls = [];
  const service = createRequestService({ create: async (...args) => { calls.push(args); return true; }, transition: async (...args) => { calls.push(args); return false; } });
  assert.equal(await service.create('f','u','x'), 'invalid_request');
  assert.equal(await service.transition('f','u','r','edit','x'), 'invalid_request');
  assert.equal(calls.length, 0);
  assert.equal(await service.create('f','u',{itemId:'milk',title:' Milk '}), 'ok');
  assert.equal(await service.transition('f','u','r','purchase'), 'request_conflict');
  assert.deepEqual(calls, [['f','u',{itemId:'milk',title:'Milk',quantity:1,unit:'piece'}],['f','u','r','purchase',undefined]]);
});
