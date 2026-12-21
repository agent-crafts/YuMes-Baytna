import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowBrandingNotice } from '../src/client/pwa-branding.ts';

const old = 'a'.repeat(16);
const current = 'b'.repeat(16);
test('only installed Apple clients receive a branding notice for a changed identity', () => {
  assert.equal(shouldShowBrandingNotice(true, old, current, false), true);
  assert.equal(shouldShowBrandingNotice(true, current, current, true), false);
  assert.equal(shouldShowBrandingNotice(false, old, current, true), false);
  assert.equal(shouldShowBrandingNotice(true, null, current, false), false);
  assert.equal(shouldShowBrandingNotice(true, null, current, true), true);
  assert.equal(shouldShowBrandingNotice(true, old, undefined, true), false);
});
