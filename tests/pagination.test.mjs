import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePagination, resolvePagination } from '../src/shared/pagination.ts';

test('pagination validates page and size parameters', () => {
  assert.deepEqual(parsePagination(), { page: 1, pageSize: 10 });
  assert.deepEqual(parsePagination('2', '20'), { page: 2, pageSize: 20 });
  for (const page of ['', '0', '-1', '1.5', '01', '1e2', '1000000']) {
    assert.equal(parsePagination(page, '10'), null);
  }
  for (const size of ['', '0', '11', '100', '-10']) {
    assert.equal(parsePagination('1', size), null);
  }
});

test('pagination handles empty results, final pages and out-of-range pages', () => {
  assert.deepEqual(resolvePagination({ page: 1, pageSize: 10 }, 0),
    { page: 1, pageSize: 10, totalItems: 0, totalPages: 0, offset: 0 });
  assert.deepEqual(resolvePagination({ page: 2, pageSize: 10 }, 20),
    { page: 2, pageSize: 10, totalItems: 20, totalPages: 2, offset: 10 });
  assert.deepEqual(resolvePagination({ page: 9, pageSize: 10 }, 21),
    { page: 3, pageSize: 10, totalItems: 21, totalPages: 3, offset: 20 });
});
