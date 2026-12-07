import test from 'node:test';
import assert from 'node:assert/strict';
import { groupBy } from '../src/lib/group-by.js';
import { filterComponents } from '../src/core/components.js';

const comps = [
  { id: '1', name: 'Tokyo', groupName: 'Asia', level: 'operational', updatedAt: null },
  { id: '2', name: 'Singapore', groupName: 'Asia', level: 'degraded', updatedAt: null },
  { id: '3', name: 'API', groupName: 'General', level: 'outage', updatedAt: null },
];
const ids = (list) => list.map((c) => c.id);

test('filterComponents with defaults returns everything', () =>
  assert.deepEqual(ids(filterComponents(comps, {})), ['1', '2', '3']));
test('filterComponents filters by level', () =>
  assert.deepEqual(ids(filterComponents(comps, { level: 'degraded' })), ['2']));
test('filterComponents matches name or group, trimmed and case-insensitive', () => {
  assert.deepEqual(ids(filterComponents(comps, { query: '  ASIA ' })), ['1', '2']);
  assert.deepEqual(ids(filterComponents(comps, { query: 'tok' })), ['1']);
});
test('filterComponents ignores accents in the query and the names', () => {
  const cities = [
    {
      id: 'g',
      name: 'São Paulo, Brazil - (GRU)',
      groupName: 'Latin America',
      level: 'operational',
      updatedAt: null,
    },
    {
      id: 'b',
      name: 'Bogotá, Colombia - (BOG)',
      groupName: 'Latin America',
      level: 'operational',
      updatedAt: null,
    },
  ];
  assert.deepEqual(ids(filterComponents(cities, { query: 'sao paulo' })), ['g']);
  assert.deepEqual(ids(filterComponents(cities, { query: 'BOGOTÁ' })), ['b']);
});
test('filterComponents combines level and query', () =>
  assert.deepEqual(ids(filterComponents(comps, { level: 'operational', query: 'asia' })), ['1']));
test('filterComponents returns [] when nothing matches', () =>
  assert.deepEqual(filterComponents(comps, { query: 'zzz' }), []));
test('groupBy keeps first-seen group order', () => {
  assert.deepEqual(
    groupBy(comps, (c) => c.groupName).map((g) => [g.name, ids(g.items)]),
    [
      ['Asia', ['1', '2']],
      ['General', ['3']],
    ],
  );
});
test('groupBy of an empty list is empty', () =>
  assert.deepEqual(
    groupBy([], (x) => x),
    [],
  ));
