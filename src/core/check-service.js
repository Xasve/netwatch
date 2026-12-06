import { fetchJson, probe } from '../lib/http.js';
import { parseStatus } from './statuspage.js';
import { LEVEL_LABELS } from './status.js';

/** @typedef {import('./types.js').Service} Service */
/** @typedef {import('./types.js').ServiceResult} ServiceResult */
/** @typedef {import('../lib/http.js').RequestDeps} RequestDeps */

/** @type {Readonly<ServiceResult>} */
const API_FAILED = Object.freeze({
  level: 'unknown',
  label: LEVEL_LABELS.unknown,
  detail: 'Status API gave no usable answer.',
});

/** @type {Readonly<ServiceResult>} */
const PROBE_SETTLED = Object.freeze({
  level: 'reachable',
  label: LEVEL_LABELS.reachable,
  detail: 'No public status API. The site responds.',
});

/** @type {Readonly<ServiceResult>} */
const PROBE_FAILED = Object.freeze({
  level: 'unknown',
  label: LEVEL_LABELS.unknown,
  detail: 'Could not reach the site from this browser.',
});

/**
 * Checks one service. A probe can only ever say `reachable` or `unknown`, never
 * `operational`. Never rejects.
 * @param {Service} service
 * @param {RequestDeps} [deps]
 * @returns {Promise<ServiceResult>}
 */
export async function checkService(service, deps = {}) {
  if (service.kind === 'probe') {
    return (await probe(/** @type {string} */ (service.probeUrl), deps))
      ? PROBE_SETTLED
      : PROBE_FAILED;
  }
  try {
    const { level, description } = parseStatus(
      await fetchJson(/** @type {string} */ (service.api), deps),
    );
    // JSON that parses but carries no known indicator is not a usable answer either.
    if (level === 'unknown') return API_FAILED;
    return { level, label: LEVEL_LABELS[level], detail: description || LEVEL_LABELS[level] };
  } catch {
    return API_FAILED;
  }
}

/**
 * Checks every service in parallel. Results keep the input order.
 * @param {Service[]} services
 * @param {RequestDeps} [deps]
 * @returns {Promise<ServiceResult[]>}
 */
export function checkServices(services, deps) {
  return Promise.all(services.map((service) => checkService(service, deps)));
}
