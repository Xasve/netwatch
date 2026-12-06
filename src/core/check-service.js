import { fetchJson, HttpError, probe } from '../lib/http.js';
import { parseStatus } from './statuspage.js';
import { LEVEL_LABELS } from './status.js';

/** @typedef {import('./types.js').Service} Service */
/** @typedef {import('./types.js').ServiceResult} ServiceResult */
/** @typedef {import('../lib/http.js').RequestDeps} RequestDeps */

// Fixed-text results carry a `detailKey` so the UI can show them in the visitor's
// language; `detail` stays in English for anything that does not translate.

/** The API answered, but not with something usable: an HTTP error, non-JSON or an unknown indicator. */
const API_FAILED = Object.freeze({
  level: /** @type {const} */ ('unknown'),
  label: LEVEL_LABELS.unknown,
  detail: 'Status API gave no usable answer.',
  detailKey: 'detail.statuspageFailed',
});

/** The request itself failed: network error, CORS or timeout. */
const API_UNREACHABLE = Object.freeze({
  level: /** @type {const} */ ('unknown'),
  label: LEVEL_LABELS.unknown,
  detail: 'Could not reach the status API.',
  detailKey: 'detail.statuspageUnreachable',
});

const PROBE_SETTLED = Object.freeze({
  level: /** @type {const} */ ('reachable'),
  label: LEVEL_LABELS.reachable,
  detail: 'No public status API. The site responds.',
  detailKey: 'detail.probeReachable',
});

const PROBE_FAILED = Object.freeze({
  level: /** @type {const} */ ('unknown'),
  label: LEVEL_LABELS.unknown,
  detail: 'Could not reach the site from this browser.',
  detailKey: 'detail.probeUnreachable',
});

/**
 * An answer that arrived but was unusable (`HttpError`, or a body that is not JSON)
 * versus a request that never got an answer.
 * @param {unknown} error
 */
const gotAnswer = (error) =>
  error instanceof HttpError || (error instanceof Error && error.name === 'SyntaxError');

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
  let json;
  try {
    json = await fetchJson(/** @type {string} */ (service.api), deps);
  } catch (error) {
    return gotAnswer(error) ? API_FAILED : API_UNREACHABLE;
  }
  const { level, description } = parseStatus(json);
  // JSON that parses but carries no known indicator is not a usable answer either.
  if (level === 'unknown') return API_FAILED;
  return { level, label: LEVEL_LABELS[level], detail: description || LEVEL_LABELS[level] };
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
