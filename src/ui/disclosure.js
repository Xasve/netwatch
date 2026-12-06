/** @typedef {import('../core/types.js').Component} Component */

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
 * Groups start open when a search is active or when any item has a problem.
 * @param {Pick<Component, 'level'>[]} items
 * @param {string} query
 * @returns {boolean}
 */
export function defaultGroupOpen(items, query) {
  return query.trim() !== '' || items.some((item) => item.level !== 'operational');
}
