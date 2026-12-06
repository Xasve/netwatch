import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS,
  LEVEL_LABELS,
  levelFromIndicator,
  levelFromComponentStatus,
  tallyLevels,
  worstLevel,
} from '../src/core/status.js';

test('levelFromIndicator maps every Statuspage indicator', () => {
  assert.deepEqual(['none', 'minor', 'major', 'critical', 'maintenance'].map(levelFromIndicator), [
    'operational',
    'degraded',
    'outage',
    'outage',
    'maintenance',
  ]);
});
test('levelFromIndicator returns unknown for anything else', () => {
  for (const v of [undefined, null, '', 'NONE', 42, {}, 'constructor'])
    assert.equal(levelFromIndicator(v), 'unknown');
});
test('levelFromComponentStatus maps every Statuspage component status', () => {
  assert.deepEqual(
    [
      'operational',
      'degraded_performance',
      'partial_outage',
      'major_outage',
      'under_maintenance',
    ].map(levelFromComponentStatus),
    ['operational', 'degraded', 'degraded', 'outage', 'maintenance'],
  );
});
test('levelFromComponentStatus returns unknown for unrecognised values', () => {
  for (const v of [undefined, 'banana', 7, 'toString'])
    assert.equal(levelFromComponentStatus(v), 'unknown');
});
test('every level has an English label', () => {
  assert.deepEqual(
    LEVELS.map((l) => LEVEL_LABELS[l]),
    ['Operational', 'Degraded', 'Outage', 'Maintenance', 'Reachable', 'Unknown'],
  );
});
test('tallyLevels counts reachable and unknown as unverified, never as operational', () => {
  assert.deepEqual(
    tallyLevels([
      'operational',
      'reachable',
      'unknown',
      'degraded',
      'outage',
      'outage',
      'maintenance',
    ]),
    { operational: 1, degraded: 1, outage: 2, maintenance: 1, unverified: 2 },
  );
});
test('tallyLevels of an empty list is all zeros', () => {
  assert.deepEqual(tallyLevels([]), {
    operational: 0,
    degraded: 0,
    outage: 0,
    maintenance: 0,
    unverified: 0,
  });
});
test('worstLevel ranks outage over degraded over the rest, keeping the first on ties', () => {
  assert.equal(worstLevel(['operational', 'degraded', 'outage', 'maintenance']), 'outage');
  assert.equal(worstLevel(['operational', 'maintenance', 'unknown']), 'maintenance');
  assert.equal(worstLevel(['operational']), 'operational');
  assert.equal(worstLevel([]), 'unknown');
});
