// Preferences live in localStorage, which can be missing or throw (private mode, strict
// browsers, a page that blocks storage). Neither function ever throws; the storage is
// looked up inside the try so even a throwing `localStorage` getter is caught.

/**
 * @param {string} key
 * @param {Pick<Storage, 'getItem'>} [storage] defaults to `globalThis.localStorage`
 * @returns {string | null}
 */
export function readPref(key, storage) {
  try {
    return (storage ?? globalThis.localStorage)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/**
 * @param {string} key
 * @param {string} value
 * @param {Pick<Storage, 'setItem'>} [storage] defaults to `globalThis.localStorage`
 */
export function writePref(key, value, storage) {
  try {
    (storage ?? globalThis.localStorage)?.setItem(key, value);
  } catch {
    // Not remembered this time; the choice still applies to the open page.
  }
}
