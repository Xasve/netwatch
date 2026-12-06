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
  return text.slice(0, max - 1).trimEnd() + '…';
}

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
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(date);
}
