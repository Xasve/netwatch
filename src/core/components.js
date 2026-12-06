/** @typedef {import('./types.js').Component} Component */
/** @typedef {import('./types.js').Filter} Filter */

/**
 * Filters components by level and by a search query. The query is trimmed and matched
 * case-insensitively as a substring of the component name or its group name.
 * @param {Component[]} components
 * @param {{level?: Filter, query?: string}} options
 * @returns {Component[]}
 */
export function filterComponents(components, { level = 'all', query = '' }) {
  const needle = query.trim().toLowerCase();
  return components.filter(
    (c) =>
      (level === 'all' || c.level === level) &&
      (c.name.toLowerCase().includes(needle) || c.groupName.toLowerCase().includes(needle)),
  );
}
