/** @typedef {import('../core/types.js').Filter} Filter */

/** @type {readonly Filter[]} */
export const FILTERS = Object.freeze(['all', 'outage', 'degraded', 'maintenance', 'operational']);

/**
 * Reads the component filter (`status`) and search text (`q`) from a query string.
 * An unknown `status` falls back to `'all'`.
 * @param {string} search
 * @returns {{filter: Filter, query: string}}
 */
export function readViewState(search) {
  const params = new URLSearchParams(search);
  const status = /** @type {Filter} */ (params.get('status'));
  return { filter: FILTERS.includes(status) ? status : 'all', query: params.get('q') ?? '' };
}

/**
 * Writes the view state as a query string, leaving out default values. Returns `''`
 * when everything is a default.
 * @param {{filter: Filter, query: string}} state
 * @returns {string}
 */
export function writeViewState({ filter, query }) {
  const params = new URLSearchParams();
  if (filter !== 'all') params.set('status', filter);
  if (query !== '') params.set('q', query);
  const search = params.toString();
  return search ? `?${search}` : '';
}
