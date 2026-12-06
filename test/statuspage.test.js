import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseStatus, parseSummary, parseIncidents, incidentsUrl } from '../src/core/statuspage.js';

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/summary.json', import.meta.url), 'utf8'),
);

test('parseStatus reads indicator and description', () => {
  assert.deepEqual(parseStatus({ status: { indicator: 'major', description: 'Major outage' } }), {
    level: 'outage',
    description: 'Major outage',
  });
});
test('parseStatus tolerates missing or non-object payloads', () => {
  for (const v of [null, undefined, 'oops', [], {}, { status: null }])
    assert.deepEqual(parseStatus(v), { level: 'unknown', description: '' });
});
test('parseSummary keeps leaf components only, resolves groups and falls back to General', () => {
  assert.deepEqual(
    parseSummary(fixture).components.map((c) => [c.name, c.groupName, c.level]),
    [
      ['Tokyo, Japan - (NRT)', 'Asia', 'operational'],
      ['Singapore - (SIN)', 'Asia', 'degraded'],
      ['API', 'General', 'outage'],
      ['Dashboard', 'General', 'maintenance'],
      ['Orphan', 'General', 'degraded'],
      ['Odd', 'General', 'unknown'],
    ],
  );
});
test('parseSummary keeps string updated_at values and uses null otherwise', () => {
  assert.deepEqual(
    parseSummary(fixture)
      .components.slice(0, 3)
      .map((c) => c.updatedAt),
    ['2026-12-06T15:30:00Z', 'garbage', null],
  );
});
test('parseSummary reads the overall level and description', () => {
  const s = parseSummary(fixture);
  assert.deepEqual([s.level, s.description], ['degraded', 'Minor Service Outage']);
});
test('parseSummary uses the newest update as the incident body and keeps names verbatim', () => {
  const [first, second] = parseSummary(fixture).incidents;
  assert.deepEqual(first, {
    name: '<script>alert(1)</script>',
    status: 'investigating',
    body: 'Newest',
    updatedAt: '2026-12-06T15:30:00Z',
  });
  assert.deepEqual(second, { name: 'Quiet', status: 'monitoring', body: '', updatedAt: null });
});
test('parseSummary keeps every maintenance with its schedule or null', () => {
  const m = parseSummary(fixture).maintenances;
  assert.equal(m.length, 6);
  assert.deepEqual([m[0].scheduledFor, m[1].scheduledFor], ['2026-12-07T02:00:00Z', null]);
});
test('parseSummary returns an empty unknown summary for unusable payloads', () => {
  const junk = [
    null,
    'x',
    {},
    { components: 'nope', incidents: null },
    { components: [null, 1, 'x'], incidents: [null], scheduled_maintenances: [null] },
  ];
  for (const v of junk) {
    const s = parseSummary(v);
    assert.equal(s.level, 'unknown');
    assert.deepEqual([s.components, s.incidents, s.maintenances], [[], [], []]);
  }
});
test('parseIncidents reads unresolved incidents defensively', () => {
  assert.deepEqual(
    parseIncidents({
      incidents: [
        null,
        { name: 'Down', status: 'investigating', incident_updates: [{ body: 'x' }] },
      ],
    }),
    [{ name: 'Down', status: 'investigating', body: 'x', updatedAt: null }],
  );
  assert.deepEqual(parseIncidents('nope'), []);
});
test('incidentsUrl points at the unresolved incidents endpoint', () => {
  assert.equal(
    incidentsUrl('https://gh.test/api/v2/status.json'),
    'https://gh.test/api/v2/incidents/unresolved.json',
  );
});
