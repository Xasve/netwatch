/**
 * @typedef {'open-palette' | 'close' | 'focus-search' | 'tab-1' | 'tab-2' | 'tab-3'} Shortcut
 */

/** Plain keys (no Ctrl, Meta or Alt) and what they do outside text fields. */
const PLAIN = Object.freeze({ '/': 'focus-search', 1: 'tab-1', 2: 'tab-2', 3: 'tab-3' });

/**
 * Maps a key press to a page action. Ctrl+K or Cmd+K works everywhere; Escape closes;
 * plain-key shortcuts never fire while the visitor is typing, with a modifier held, or
 * after the visitor turned them off (`singleKeys: false`, WCAG 2.1.4).
 * @param {{key: string, ctrlKey: boolean, metaKey: boolean, altKey: boolean, targetIsEditable: boolean, singleKeys?: boolean}} event
 * @returns {Shortcut | null}
 */
export function shortcutFor({
  key,
  ctrlKey,
  metaKey,
  altKey,
  targetIsEditable,
  singleKeys = true,
}) {
  if ((ctrlKey || metaKey) && !altKey && key.toLowerCase() === 'k') return 'open-palette';
  if (key === 'Escape') return 'close';
  if (!singleKeys || targetIsEditable || ctrlKey || metaKey || altKey) return null;
  return Object.hasOwn(PLAIN, key) ? /** @type {Shortcut} */ (PLAIN[key]) : null;
}

/**
 * Whether single-key shortcuts are on, from the stored `netwatch.shortcuts` choice.
 * Only `'off'` turns them off; anything else, including nothing stored, means on.
 * @param {string | null} stored
 * @returns {boolean}
 */
export function singleKeysOn(stored) {
  return stored !== 'off';
}
