import test from 'node:test';
import assert from 'node:assert/strict';
import { TABS, tabFromHash, nextTabIndex } from '../src/ui/tabs.js';

test('tabFromHash reads known tabs and falls back to cloudflare', () => {
  assert.deepEqual(['#games', '#web', '#cloudflare', '', '#', '#nope', 'games'].map(tabFromHash), [
    'games',
    'web',
    'cloudflare',
    'cloudflare',
    'cloudflare',
    'cloudflare',
    'cloudflare',
  ]);
});
test('nextTabIndex wraps arrows and handles Home/End', () => {
  const n = TABS.length;
  assert.deepEqual(
    [
      nextTabIndex(n - 1, 'ArrowRight', n),
      nextTabIndex(0, 'ArrowLeft', n),
      nextTabIndex(1, 'Home', n),
      nextTabIndex(0, 'End', n),
    ],
    [0, n - 1, 0, n - 1],
  );
});
test('nextTabIndex ignores other keys', () => assert.equal(nextTabIndex(0, 'Enter', 3), null));
