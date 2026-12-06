/** The page's tabs, in display order. The first one is the default. */
export const TABS = Object.freeze(['cloudflare', 'games', 'web']);

/**
 * Reads the tab name from a location hash such as `#games`. Anything unknown or empty
 * gives the default tab.
 * @param {string} hash
 * @returns {string}
 */
export function tabFromHash(hash) {
  const name = hash.startsWith('#') ? hash.slice(1) : '';
  return TABS.includes(name) ? name : TABS[0];
}

/**
 * Works out which tab a key press moves to, following the ARIA tabs pattern.
 * Arrows wrap around; Home and End jump to the ends. Other keys give `null`.
 * @param {number} current
 * @param {string} key
 * @param {number} count
 * @returns {number | null}
 */
export function nextTabIndex(current, key, count) {
  switch (key) {
    case 'ArrowRight':
      return (current + 1) % count;
    case 'ArrowLeft':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
