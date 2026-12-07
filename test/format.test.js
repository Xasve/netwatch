import test from 'node:test';
import assert from 'node:assert/strict';
import { truncate, formatDateTime } from '../src/lib/format.js';

test('truncate leaves short text alone', () => assert.equal(truncate('abc', 5), 'abc'));
test('truncate cuts long text to max characters ending in an ellipsis', () => {
  const out = truncate('a'.repeat(300), 280);
  assert.equal(out.length, 280);
  assert.ok(out.endsWith('…'));
});
test('truncate never leaves half a surrogate pair', () => {
  const out = truncate('a'.repeat(278) + '😀b', 280);
  assert.ok(out.isWellFormed());
  assert.equal(out, 'a'.repeat(278) + '…');
});
test('truncate returns an empty string for non-strings', () => assert.equal(truncate(null), ''));
test('formatDateTime formats in the given locale and time zone', () => {
  assert.match(
    formatDateTime('2026-12-06T15:30:00Z', { locale: 'en-US', timeZone: 'UTC' }),
    /^Dec 6, 2026, 3:30\sPM$/u,
  );
});
test('formatDateTime returns null for missing or invalid dates', () => {
  assert.equal(formatDateTime(undefined), null);
  assert.equal(formatDateTime('not a date'), null);
});
