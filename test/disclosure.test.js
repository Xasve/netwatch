import test from 'node:test';
import assert from 'node:assert/strict';
import { isOpen, defaultGroupOpen } from '../src/ui/disclosure.js';

const ok = { level: 'operational' };
const bad = { level: 'degraded' };
test('isOpen prefers an explicit toggle over the fallback', () => {
  const toggles = new Map([['group:Asia', false]]);
  assert.equal(isOpen(toggles, 'group:Asia', true), false);
  assert.equal(isOpen(toggles, 'group:Europe', true), true);
});
test('groups with problems or under an active search start open', () => {
  assert.equal(defaultGroupOpen([ok, ok], ''), false);
  assert.equal(defaultGroupOpen([ok, bad], ''), true);
  assert.equal(defaultGroupOpen([ok], '  tok '), true);
});
