/** @typedef {import('../core/types.js').Filter} Filter */

/**
 * Whether a card or group is open: what the visitor chose wins, otherwise `fallback`.
 * @param {Map<string, boolean>} toggles keyed by `data-disclosure` id
 * @param {string} id
 * @param {boolean} fallback
 * @returns {boolean}
 */
export function isOpen(toggles, id, fallback) {
  return toggles.get(id) ?? fallback;
}

/**
 * Groups start closed; they start open only while a search or a status filter is active,
 * so the visitor sees what matched. A problem alone does not open a group: its summary
 * already counts the problems.
 * @param {{query?: string, filter?: Filter}} view
 * @returns {boolean}
 */
export function defaultGroupOpen({ query = '', filter = 'all' }) {
  return query.trim() !== '' || filter !== 'all';
}
