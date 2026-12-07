import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchJson, probe, HttpError } from '../src/lib/http.js';
import { hanging } from './helpers.js';

test('fetchJson returns parsed JSON', async () => {
  assert.deepEqual(
    await fetchJson('https://x.test', { fetchImpl: async () => Response.json({ a: 1 }) }),
    { a: 1 },
  );
});
test('fetchJson rejects with HttpError on non-2xx', async () => {
  await assert.rejects(
    fetchJson('https://x.test', { fetchImpl: async () => new Response('', { status: 503 }) }),
    (e) => e instanceof HttpError && e.status === 503,
  );
});
test('fetchJson rejects on invalid JSON', async () => {
  await assert.rejects(
    fetchJson('https://x.test', { fetchImpl: async () => new Response('<html>') }),
  );
});
test('fetchJson times out a request that hangs', async () => {
  await assert.rejects(fetchJson('https://x.test', { fetchImpl: hanging, timeoutMs: 20 }), {
    name: 'TimeoutError',
  });
});
test('probe resolves true when the request settles and false when it fails or hangs', async () => {
  assert.equal(await probe('https://x.test', { fetchImpl: async () => new Response(null) }), true);
  assert.equal(
    await probe('https://x.test', {
      fetchImpl: async () => {
        throw new TypeError('blocked');
      },
    }),
    false,
  );
  assert.equal(await probe('https://x.test', { fetchImpl: hanging, timeoutMs: 20 }), false);
});
test('probe sends a no-cors HEAD request', async () => {
  let init;
  await probe('https://x.test', {
    fetchImpl: async (_u, i) => {
      init = i;
      return new Response(null);
    },
  });
  assert.deepEqual([init.mode, init.method], ['no-cors', 'HEAD']);
});
