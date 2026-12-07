import test from 'node:test';
import assert from 'node:assert/strict';
import { isOpen, defaultGroupOpen } from '../src/ui/disclosure.js';

test('isOpen prefers an explicit toggle over the fallback', () => {
  const toggles = new Map([['group:Asia', false]]);
  assert.equal(isOpen(toggles, 'group:Asia', true), false);
  assert.equal(isOpen(toggles, 'group:Europe', true), true);
});
test('groups start closed unless a search or a status filter is active', () => {
  assert.equal(defaultGroupOpen({ query: '', filter: 'all' }), false);
  assert.equal(defaultGroupOpen({ query: '   ', filter: 'all' }), false);
  assert.equal(defaultGroupOpen({ query: '  tok ', filter: 'all' }), true);
  assert.equal(defaultGroupOpen({ query: '', filter: 'degraded' }), true);
  assert.equal(defaultGroupOpen({}), false);
});
