import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, WEB_SERVICES, validateServices } from '../src/services.js';

const all = [...GAMES, ...WEB_SERVICES];
const base = {
  id: 'g',
  name: 'Google',
  category: 'Google',
  kind: 'probe',
  probeUrl: 'https://google.test',
  link: 'https://google.test/status',
};

test('the shipped registries are valid', () => assert.deepEqual(validateServices(all), []));
test('the shipped categories are the English set', () => {
  assert.deepEqual([...new Set(all.map((s) => s.category))].sort(), [
    'AI',
    'Cloud',
    'Communication',
    'Entertainment',
    'Gaming',
    'Google',
    'Meta',
    'Microsoft',
  ]);
});
test('Google Search is a probe and Claude and ChatGPT use their Statuspage APIs', () => {
  const byName = Object.fromEntries(all.map((s) => [s.name, s]));
  assert.equal(byName['Google Search'].kind, 'probe');
  assert.equal(byName['Claude (Anthropic)'].api, 'https://status.claude.com/api/v2/status.json');
  assert.equal(byName['ChatGPT (OpenAI)'].api, 'https://status.openai.com/api/v2/status.json');
});
test('a probe service needs a probeUrl', () =>
  assert.deepEqual(validateServices([{ ...base, probeUrl: undefined }]), [
    'g: probe service needs an https probeUrl',
  ]));
test('a statuspage service needs a Statuspage api url', () => {
  assert.deepEqual(
    validateServices([{ ...base, kind: 'statuspage', api: 'https://x.test/status' }]),
    ['g: statuspage service needs an https api ending in /api/v2/status.json'],
  );
});
test('ids must be unique', () =>
  assert.deepEqual(validateServices([base, base]), ['g: duplicate id']));
test('links must be https', () =>
  assert.deepEqual(validateServices([{ ...base, link: 'http://x.test' }]), [
    'g: link must be an https URL',
  ]));
test('an id is required', () =>
  assert.deepEqual(
    validateServices([
      { ...base, id: undefined },
      { ...base, id: ' ' },
    ]),
    ['undefined: missing id', ' : missing id'],
  ));
test('name, category and kind are required', () => {
  assert.deepEqual(validateServices([{ ...base, name: '', category: '', kind: 'ping' }]), [
    'g: missing name',
    'g: missing category',
    'g: kind must be statuspage or probe',
  ]);
});
test('X is probed through api.x.com, which has no same-origin CORP header', () => {
  const x = [...GAMES, ...WEB_SERVICES].find((s) => s.name === 'X (Twitter)');
  assert.deepEqual([x.kind, x.probeUrl], ['probe', 'https://api.x.com/']);
});
test('Reddit uses its Statuspage API', () => {
  const reddit = all.find((s) => s.id === 'reddit');
  assert.deepEqual(
    [reddit?.category, reddit?.kind, reddit?.api, reddit?.link],
    [
      'Communication',
      'statuspage',
      'https://www.redditstatus.com/api/v2/status.json',
      'https://www.redditstatus.com',
    ],
  );
});
