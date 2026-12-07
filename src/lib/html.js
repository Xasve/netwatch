/** Markup that is already safe to put into the DOM. Only `html` and `raw` create it. */
export class SafeHtml {
  #markup;

  /** @param {string} markup */
  constructor(markup) {
    this.#markup = markup;
  }

  toString() {
    return this.#markup;
  }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * Escapes the five HTML-significant characters. `null` and `undefined` become `''`.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value == null) return '';
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

/**
 * Marks trusted markup as safe. Never pass it a string that came from the network.
 * @param {string} markup
 * @returns {SafeHtml}
 */
export function raw(markup) {
  return new SafeHtml(String(markup));
}

/** @param {unknown} value @returns {string} */
function toMarkup(value) {
  if (value instanceof SafeHtml) return value.toString();
  if (Array.isArray(value)) return value.map(toMarkup).join('');
  if (value == null || value === false) return '';
  return escapeHtml(String(value));
}

/**
 * Tagged template that escapes every interpolated value unless it is already `SafeHtml`.
 * Arrays are joined without separators; `null`, `undefined` and `false` render nothing.
 * @param {TemplateStringsArray} strings
 * @param {...unknown} values
 * @returns {SafeHtml}
 */
export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += toMarkup(values[i]) + strings[i + 1];
  return new SafeHtml(out);
}
