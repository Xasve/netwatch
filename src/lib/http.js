import { REQUEST_TIMEOUT_MS } from '../config.js';

/** A response that arrived but was not 2xx. */
export class HttpError extends Error {
  /** @param {number} status */
  constructor(status) {
    super(`HTTP ${status}`);
    this.name = 'HttpError';
    /** @type {number} */
    this.status = status;
  }
}

/**
 * @typedef {object} RequestDeps
 * @property {typeof fetch} [fetchImpl]
 * @property {number} [timeoutMs]
 */

/**
 * GETs a URL and parses the body as JSON. Rejects on timeout, on a non-2xx status
 * (`HttpError`) and on a body that is not JSON.
 * @param {string} url
 * @param {RequestDeps} [deps]
 * @returns {Promise<unknown>}
 */
export async function fetchJson(
  url,
  { fetchImpl = globalThis.fetch, timeoutMs = REQUEST_TIMEOUT_MS } = {},
) {
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new HttpError(response.status);
  return response.json();
}

/**
 * Checks whether a site answers at all. The request is `no-cors`, so the response is
 * opaque: `true` only means the request settled, not that the service works.
 * Never rejects.
 * @param {string} url
 * @param {RequestDeps} [deps]
 * @returns {Promise<boolean>}
 */
export async function probe(
  url,
  { fetchImpl = globalThis.fetch, timeoutMs = REQUEST_TIMEOUT_MS } = {},
) {
  try {
    await fetchImpl(url, {
      mode: 'no-cors',
      method: 'HEAD',
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    return true;
  } catch {
    return false;
  }
}
