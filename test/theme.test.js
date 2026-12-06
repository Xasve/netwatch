import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTheme, toggleTheme } from '../src/ui/theme.js';

test('resolveTheme honours a stored choice', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
});
test('resolveTheme follows the system when nothing valid is stored', () => {
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme('purple', false), 'light');
});
test('toggleTheme flips', () =>
  assert.deepEqual([toggleTheme('dark'), toggleTheme('light')], ['light', 'dark']));
