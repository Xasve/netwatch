import { levelFromComponentStatus, levelFromIndicator } from './status.js';
import { truncate } from '../lib/format.js';

/** @typedef {import('./types.js').Level} Level */
/** @typedef {import('./types.js').Summary} Summary */
/** @typedef {import('./types.js').Incident} Incident */

const FALLBACK_GROUP = 'General';

/** @param {unknown} value @returns {value is Record<string, any>} */
const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Keeps the object entries of an array; anything that is not an array becomes `[]`. */
const records = (/** @type {unknown} */ value) =>
  Array.isArray(value) ? value.filter(isRecord) : [];

/** Keeps the entries that carry a string `name`. */
const named = (/** @type {Record<string, any>[]} */ list) =>
  list.filter((entry) => typeof entry.name === 'string');

const text = (/** @type {unknown} */ value) => (typeof value === 'string' ? value : '');
const stringOrNull = (/** @type {unknown} */ value) => (typeof value === 'string' ? value : null);

/**
 * Reads a Statuspage `status.json` (or the `status` part of `summary.json`). Never throws.
 * @param {unknown} json
 * @returns {{level: Level, description: string}}
 */
export function parseStatus(json) {
  const status = isRecord(json) && isRecord(json.status) ? json.status : {};
  return { level: levelFromIndicator(status.indicator), description: text(status.description) };
}

/**
 * Reads the `incidents` of a Statuspage `summary.json`, which lists only unresolved
 * ones. Never throws.
 * @param {unknown} json
 * @returns {Incident[]}
 */
export function parseIncidents(json) {
  const root = isRecord(json) ? json : {};
  return named(records(root.incidents)).map((incident) => ({
    name: incident.name,
    status: text(incident.status),
    // Statuspage lists the newest update first.
    body: truncate(records(incident.incident_updates)[0]?.body),
    updatedAt: stringOrNull(incident.updated_at),
  }));
}

/**
 * Where to read a Statuspage service's unresolved incidents: the `summary.json` next to
 * its `status.json`. Not `incidents/unresolved.json`, which some Statuspage-compatible
 * pages (OpenAI's) answer with a 404.
 * @param {string} api
 * @returns {string}
 */
export function incidentsUrl(api) {
  return api.replace(/\/api\/v2\/status\.json$/, '/api/v2/summary.json');
}

/**
 * Reads a Statuspage `summary.json`. Never throws: anything unusable becomes an empty,
 * `unknown` summary.
 * @param {unknown} json
 * @returns {Summary}
 */
export function parseSummary(json) {
  const root = isRecord(json) ? json : {};
  const { level, description } = parseStatus(root);
  const all = named(records(root.components));

  // Built once so the lookup stays O(n) with hundreds of components. Only string ids
  // count, so a component with no group_id can never match a group with no id.
  const groupNames = new Map(
    all
      .filter((c) => c.group === true && typeof c.id === 'string')
      .map((group) => [group.id, group.name]),
  );

  const components = all
    .filter((c) => c.group !== true)
    .map((c) => ({
      id: text(c.id),
      name: c.name,
      groupName: groupNames.get(c.group_id) ?? FALLBACK_GROUP,
      level: levelFromComponentStatus(c.status),
      updatedAt: stringOrNull(c.updated_at),
    }));

  const incidents = parseIncidents(root);

  const maintenances = named(records(root.scheduled_maintenances)).map((m) => ({
    name: m.name,
    scheduledFor: stringOrNull(m.scheduled_for),
  }));

  return { level, description, components, incidents, maintenances };
}
