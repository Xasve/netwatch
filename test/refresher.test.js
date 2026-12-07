import test from 'node:test';
import assert from 'node:assert/strict';
import { createRefresher, isStale } from '../src/lib/refresher.js';

test('overlapping calls share one in-flight run, and the next call starts a new run', async () => {
  let runs = 0;
  let release;
  const refresh = createRefresher(() => {
    runs++;
    return new Promise((r) => (release = r));
  });
  const a = refresh();
  const b = refresh();
  assert.equal(a, b);
  release();
  await a;
  const c = refresh();
  release();
  await c;
  assert.equal(runs, 2);
});
test('a rejected run is reported and does not wedge later runs', async () => {
  const errors = [];
  let n = 0;
  const refresh = createRefresher(
    async () => {
      n++;
      if (n === 1) throw new Error('boom');
    },
    { onError: (e) => errors.push(e.message) },
  );
  await refresh();
  await refresh();
  assert.deepEqual([n, errors], [2, ['boom']]);
});
test('a synchronously throwing task does not wedge later runs', async () => {
  const errors = [];
  let n = 0;
  const refresh = createRefresher(
    () => {
      n++;
      if (n === 1) throw new Error('sync');
      return Promise.resolve();
    },
    { onError: (e) => errors.push(e.message) },
  );
  await refresh();
  await refresh();
  assert.deepEqual([n, errors], [2, ['sync']]);
});

test('isStale treats a missing timestamp as stale and compares age against the window', () => {
  const now = Date.now();
  assert.equal(isStale(null, now, 120_000), true);
  assert.equal(isStale(new Date(now), now, 120_000), false);
  assert.equal(isStale(new Date(now - 119_000), now, 120_000), false);
  assert.equal(isStale(new Date(now - 120_000), now, 120_000), true);
  assert.equal(isStale(new Date(now - 121_000), now, 120_000), true);
});
