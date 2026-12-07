/** @typedef {'light' | 'dark'} Theme */

/** @type {readonly Theme[]} */
export const THEMES = Object.freeze(['light', 'dark']);

// The inline script in index.html repeats this logic so the theme is set before the
// first paint; keep the two in sync.

/**
 * A valid stored choice wins; otherwise the theme follows the system.
 * @param {unknown} stored
 * @param {boolean} prefersDark
 * @returns {Theme}
 */
export function resolveTheme(stored, prefersDark) {
  if (THEMES.includes(/** @type {Theme} */ (stored))) return /** @type {Theme} */ (stored);
  return prefersDark ? 'dark' : 'light';
}

/**
 * @param {Theme} theme
 * @returns {Theme}
 */
export function toggleTheme(theme) {
  return theme === 'dark' ? 'light' : 'dark';
}
