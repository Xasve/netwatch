import test from 'node:test';
import assert from 'node:assert/strict';
import { readViewState, writeViewState } from '../src/ui/view-state.js';

test('readViewState reads status and q', () =>
  assert.deepEqual(readViewState('?status=degraded&q=asia'), {
    filter: 'degraded',
    query: 'asia',
  }));
test('readViewState falls back for missing or unknown values', () => {
  assert.deepEqual(readViewState(''), { filter: 'all', query: '' });
  assert.deepEqual(readViewState('?status=banana'), { filter: 'all', query: '' });
});
test('writeViewState omits defaults', () => {
  assert.equal(writeViewState({ filter: 'all', query: '' }), '');
  assert.equal(writeViewState({ filter: 'degraded', query: 'asia' }), '?status=degraded&q=asia');
  assert.equal(writeViewState({ filter: 'all', query: 'asia' }), '?q=asia');
});
test('writeViewState round-trips spaces and symbols', () => {
  const state = { filter: 'outage', query: 'São Paulo & co' };
  assert.deepEqual(readViewState(writeViewState(state)), state);
});
