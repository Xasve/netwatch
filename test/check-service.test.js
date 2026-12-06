import test from 'node:test';
import assert from 'node:assert/strict';
import { checkService, checkServices } from '../src/core/check-service.js';
import { hanging } from './helpers.js';

const sp = {
  id: 'gh',
  name: 'GitHub',
  category: 'Cloud',
  kind: 'statuspage',
  api: 'https://gh.test/api/v2/status.json',
  link: 'https://gh.test',
};
const pr = {
  id: 'nf',
  name: 'Netflix',
  category: 'Entertainment',
  kind: 'probe',
  probeUrl: 'https://nf.test',
  link: 'https://nf.test/help',
};
const reply =
  (body, status = 200) =>
  async () =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

test('statuspage service maps the indicator and keeps the description', async () => {
  assert.deepEqual(
    await checkService(sp, {
      fetchImpl: reply({ status: { indicator: 'minor', description: 'Partial outage' } }),
    }),
    { level: 'degraded', label: 'Degraded', detail: 'Partial outage' },
  );
});
test('statuspage service with HTTP 500 is unknown', async () => {
  assert.deepEqual(await checkService(sp, { fetchImpl: reply('', 500) }), {
    level: 'unknown',
    label: 'Unknown',
    detail: 'Status API gave no usable answer.',
  });
});
test('statuspage service returning HTML is unknown', async () => {
  assert.equal((await checkService(sp, { fetchImpl: reply('<html>') })).level, 'unknown');
});
test('statuspage service that hangs is unknown after the timeout', async () => {
  assert.equal((await checkService(sp, { fetchImpl: hanging, timeoutMs: 20 })).level, 'unknown');
});
test('probe service whose site responds is reachable, never operational', async () => {
  assert.deepEqual(await checkService(pr, { fetchImpl: async () => new Response(null) }), {
    level: 'reachable',
    label: 'Reachable',
    detail: 'No public status API. The site responds.',
  });
});
test('probe service that fails is unknown', async () => {
  assert.deepEqual(
    await checkService(pr, {
      fetchImpl: async () => {
        throw new TypeError('x');
      },
    }),
    { level: 'unknown', label: 'Unknown', detail: 'Could not reach the site from this browser.' },
  );
});
test('checkServices keeps input order even when one service hangs', async () => {
  const fetchImpl = (url, init) =>
    url.startsWith('https://gh') ? hanging(url, init) : Promise.resolve(new Response(null));
  assert.deepEqual(
    (await checkServices([sp, pr], { fetchImpl, timeoutMs: 20 })).map((r) => r.level),
    ['unknown', 'reachable'],
  );
});
test('statuspage service returning JSON without a known indicator is unknown', async () => {
  for (const body of [{}, { status: { indicator: 'banana', description: 'x' } }]) {
    assert.deepEqual(await checkService(sp, { fetchImpl: reply(body) }), {
      level: 'unknown',
      label: 'Unknown',
      detail: 'Status API gave no usable answer.',
    });
  }
});
test('statuspage service without a description shows the level label as detail', async () => {
  assert.deepEqual(
    await checkService(sp, { fetchImpl: reply({ status: { indicator: 'none' } }) }),
    { level: 'operational', label: 'Operational', detail: 'Operational' },
  );
});
