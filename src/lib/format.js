/**
 * Cuts text to at most `max` characters, ending in an ellipsis when it was cut.
 * Anything that is not a string becomes `''`.
 * @param {unknown} text
 * @param {number} [max]
 * @returns {string}
 */
export function truncate(text, max = 280) {
  if (typeof text !== 'string') return '';
  if (text.length <= max) return text;
  // A cut between the two halves of a surrogate pair (most emoji) would leave half a
  // character. A flag or a joined emoji can still be cut between its code points.
  const cut = text.slice(0, max - 1);
  return (/[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut).trimEnd() + '…';
}

/**
 * One formatter per locale and time zone. Building one costs far more than using it, and a
 * render formats hundreds of dates.
 * shortcut: a formatter keeps the system time zone it was built with, so a tab left open
 * while the computer changes time zone shows the old one until it is reloaded.
 */
const formatters = /** @type {Map<string, Intl.DateTimeFormat>} */ (new Map());

/**
 * Formats a date and time for display, or returns `null` when the value is missing or
 * not a valid date. Uses the visitor's locale and time zone unless told otherwise.
 * @param {unknown} value
 * @param {{locale?: string, timeZone?: string}} [opts]
 * @returns {string | null}
 */
export function formatDateTime(value, { locale, timeZone } = {}) {
  if (value == null) return null;
  const date = new Date(/** @type {any} */ (value));
  if (Number.isNaN(date.getTime())) return null;
  const key = `${locale}|${timeZone}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    });
    formatters.set(key, formatter);
  }
  return formatter.format(date);
}
