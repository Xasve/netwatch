/** @typedef {import('./types.js').Component} Component */
/** @typedef {import('./types.js').Filter} Filter */

/**
 * Text folded for searching: lower case without accents, so "sao paulo" finds "São Paulo".
 * @param {string} text
 * @returns {string}
 */
export const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Filters components by level and by a search query. The query is trimmed and matched,
 * ignoring case and accents, as a substring of the component name or its group name.
 * @param {Component[]} components
 * @param {{level?: Filter, query?: string}} options
 * @returns {Component[]}
 */
export function filterComponents(components, { level = 'all', query = '' }) {
  const needle = fold(query.trim());
  return components.filter(
    (c) =>
      (level === 'all' || c.level === level) &&
      (fold(c.name).includes(needle) || fold(c.groupName).includes(needle)),
  );
}
