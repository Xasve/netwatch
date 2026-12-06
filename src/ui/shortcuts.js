/**
 * @typedef {'open-palette' | 'close' | 'focus-search' | 'tab-1' | 'tab-2' | 'tab-3'} Shortcut
 */

/** Plain keys (no Ctrl, Meta or Alt) and what they do outside text fields. */
const PLAIN = Object.freeze({ '/': 'focus-search', 1: 'tab-1', 2: 'tab-2', 3: 'tab-3' });

/**
 * Maps a key press to a page action. Ctrl+K or Cmd+K works everywhere; Escape closes;
 * plain-key shortcuts never fire while the visitor is typing, or with a modifier held.
 * @param {{key: string, ctrlKey: boolean, metaKey: boolean, altKey: boolean, targetIsEditable: boolean}} event
 * @returns {Shortcut | null}
 */
export function shortcutFor({ key, ctrlKey, metaKey, altKey, targetIsEditable }) {
  if ((ctrlKey || metaKey) && !altKey && key.toLowerCase() === 'k') return 'open-palette';
  if (key === 'Escape') return 'close';
  if (targetIsEditable || ctrlKey || metaKey || altKey) return null;
  return Object.hasOwn(PLAIN, key) ? /** @type {Shortcut} */ (PLAIN[key]) : null;
}
