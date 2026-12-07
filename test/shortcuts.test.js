import test from 'node:test';
import assert from 'node:assert/strict';
import { shortcutFor, singleKeysOn } from '../src/ui/shortcuts.js';

const ev = (key, extra = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  targetIsEditable: false,
  ...extra,
});
test('plain keys map to actions outside inputs', () => {
  assert.deepEqual(
    ['/', '1', '2', '3', 'x'].map((k) => shortcutFor(ev(k))),
    ['focus-search', 'tab-1', 'tab-2', 'tab-3', null],
  );
});
test('plain keys are ignored while typing', () => {
  for (const k of ['/', '1', 'k'])
    assert.equal(shortcutFor(ev(k, { targetIsEditable: true })), null);
});
test('Ctrl+K and Cmd+K open the palette, even while typing', () => {
  assert.equal(shortcutFor(ev('k', { ctrlKey: true })), 'open-palette');
  assert.equal(shortcutFor(ev('K', { metaKey: true, targetIsEditable: true })), 'open-palette');
});
test('Escape closes and modified digits are left to the browser', () => {
  assert.equal(shortcutFor(ev('Escape', { targetIsEditable: true })), 'close');
  assert.equal(shortcutFor(ev('1', { ctrlKey: true })), null);
  assert.equal(shortcutFor(ev('/', { altKey: true })), null);
});
test('single-key shortcuts can be turned off, while Ctrl+K and Escape keep working', () => {
  const off = { singleKeys: false };
  assert.deepEqual(
    ['/', '1', '2', '3'].map((k) => shortcutFor(ev(k, off))),
    [null, null, null, null],
  );
  assert.equal(shortcutFor(ev('k', { ctrlKey: true, ...off })), 'open-palette');
  assert.equal(shortcutFor(ev('Escape', off)), 'close');
});
test('single-key shortcuts are on unless the stored choice is off', () => {
  assert.deepEqual(['off', 'on', null, 'nonsense'].map(singleKeysOn), [false, true, true, true]);
});
