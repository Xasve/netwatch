/** @typedef {import('./types.js').Level} Level */
/** @typedef {import('./types.js').LevelTally} LevelTally */

/** @type {readonly Level[]} */
export const LEVELS = Object.freeze([
  'operational',
  'degraded',
  'outage',
  'maintenance',
  'reachable',
  'unknown',
]);

/** @type {Readonly<Record<Level, string>>} */
export const LEVEL_LABELS = Object.freeze({
  operational: 'Operational',
  degraded: 'Degraded',
  outage: 'Outage',
  maintenance: 'Maintenance',
  reachable: 'Reachable',
  unknown: 'Unknown',
});

/** Statuspage `status.indicator` values. */
const FROM_INDICATOR = Object.freeze({
  none: 'operational',
  minor: 'degraded',
  major: 'outage',
  critical: 'outage',
  maintenance: 'maintenance',
});

/** Statuspage `components[].status` values. */
const FROM_COMPONENT_STATUS = Object.freeze({
  operational: 'operational',
  degraded_performance: 'degraded',
  partial_outage: 'degraded',
  major_outage: 'outage',
  under_maintenance: 'maintenance',
});

/**
 * @param {Readonly<Record<string, Level>>} table
 * @param {unknown} key
 * @returns {Level}
 */
function lookup(table, key) {
  return typeof key === 'string' && Object.hasOwn(table, key) ? table[key] : 'unknown';
}

/** @param {unknown} indicator @returns {Level} */
export const levelFromIndicator = (indicator) => lookup(FROM_INDICATOR, indicator);

/** @param {unknown} status @returns {Level} */
export const levelFromComponentStatus = (status) => lookup(FROM_COMPONENT_STATUS, status);

/** Levels that come from a real status API and count as themselves. */
const VERIFIED = new Set(['operational', 'degraded', 'outage', 'maintenance']);

/**
 * Counts levels. `reachable` and `unknown` are both "not verified": a ping that
 * answers says nothing about whether the service works.
 * @param {Level[]} levels
 * @returns {LevelTally}
 */
export function tallyLevels(levels) {
  const tally = { operational: 0, degraded: 0, outage: 0, maintenance: 0, unverified: 0 };
  for (const level of levels) tally[VERIFIED.has(level) ? level : 'unverified']++;
  return tally;
}

/**
 * How bad a level is, for ordering: outage, then degraded, then maintenance, reachable
 * and unknown, then operational.
 * @type {Readonly<Record<Level, number>>}
 */
export const SEVERITY = Object.freeze({
  operational: 0,
  maintenance: 1,
  reachable: 1,
  unknown: 1,
  degraded: 2,
  outage: 3,
});

/**
 * The most severe level in a list; the first one wins a tie. An empty list is `unknown`.
 * @param {Level[]} levels
 * @returns {Level}
 */
export function worstLevel(levels) {
  let worst = /** @type {Level | null} */ (null);
  for (const level of levels)
    if (worst === null || SEVERITY[level] > SEVERITY[worst]) worst = level;
  return worst ?? 'unknown';
}
