import test from 'node:test';
import assert from 'node:assert/strict';
import { requestApi, RequestApiError } from '../src/client/features/requests/api/request-api.ts';
test('request API encodes tenant and request identifiers and exposes conflicts', async () => {
  const original = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, options) => {
      calls.push({url,options});
      return new Response(JSON.stringify({updated:true}), {status: calls.length === 1 ? 409 : 200});
    };
    await assert.rejects(requestApi.purchase('family/a','request/b'), error => error instanceof RequestApiError && error.status === 409);
    assert.equal(calls[0].url,'/api/families/family%2Fa/requests/request%2Fb/purchased');
    assert.equal(calls[0].options.method,'POST');
    assert.equal(calls[0].options.credentials,'same-origin');
    await requestApi.purchase('f','r');
    assert.equal(calls[1].url,'/api/families/f/requests/r/purchased');
    const controller = new AbortController();
    await requestApi.list('f','purchased',controller.signal);
    assert.equal(calls[2].url,'/api/families/f/requests?status=purchased');
    assert.equal(calls[2].options.signal,controller.signal);
    assert.equal(calls[2].options.cache,'no-store');
  } finally { globalThis.fetch = original; }
});
