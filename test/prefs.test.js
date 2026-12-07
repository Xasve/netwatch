import test from 'node:test';
import assert from 'node:assert/strict';
import { readPref, writePref } from '../src/lib/prefs.js';
import { singleKeysOn } from '../src/ui/shortcuts.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
};
const broken = {
  getItem() {
    throw new Error('denied');
  },
  setItem() {
    throw new Error('denied');
  },
};

test('prefs round-trip through storage', () => {
  const s = memory();
  writePref('netwatch.lang', 'es', s);
  assert.equal(readPref('netwatch.lang', s), 'es');
});
test('prefs never throw when storage is unavailable', () => {
  assert.equal(readPref('netwatch.lang', broken), null);
  assert.doesNotThrow(() => writePref('netwatch.lang', 'es', broken));
  assert.equal(readPref('netwatch.lang', undefined), null);
});
test('the single-key shortcuts choice is remembered and defaults to on', () => {
  const s = memory();
  assert.equal(singleKeysOn(readPref('netwatch.shortcuts', s)), true);
  writePref('netwatch.shortcuts', 'off', s);
  assert.equal(singleKeysOn(readPref('netwatch.shortcuts', s)), false);
  assert.equal(singleKeysOn(readPref('netwatch.shortcuts', broken)), true);
});
