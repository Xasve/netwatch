import { LANGUAGES, MESSAGES } from './messages.js';

/**
 * @typedef {(key: string, params?: Record<string, string | number>) => string} Translate
 */

/**
 * Returns a translator for `lang`. A key is looked up in `lang`, then in English, and
 * otherwise comes back as the key itself. Each `{name}` is replaced by
 * `String(params[name])`; a placeholder with no matching param is left as it is.
 * @param {string} lang
 * @returns {Translate}
 */
export function createTranslator(lang) {
  const dict = Object.hasOwn(MESSAGES, lang) ? MESSAGES[/** @type {'en' | 'es'} */ (lang)] : {};
  return (key, params = {}) => {
    const template = Object.hasOwn(dict, key)
      ? dict[key]
      : Object.hasOwn(MESSAGES.en, key)
        ? MESSAGES.en[key]
        : key;
    return template.replace(/\{(\w+)\}/g, (match, name) =>
      Object.hasOwn(params, name) ? String(params[name]) : match,
    );
  };
}

/**
 * Picks the UI language: a valid stored choice first, then the first browser language
 * whose base subtag is supported (`es-CR` gives `es`), otherwise English.
 * @param {{stored?: unknown, navigatorLanguages?: readonly string[]}} sources
 * @returns {'en' | 'es'}
 */
export function detectLanguage({ stored, navigatorLanguages = [] }) {
  const supported = (/** @type {unknown} */ value) =>
    typeof value === 'string' && LANGUAGES.includes(value);
  if (supported(stored)) return /** @type {'en' | 'es'} */ (stored);
  for (const tag of navigatorLanguages) {
    const base = String(tag).toLowerCase().split('-')[0];
    if (supported(base)) return /** @type {'en' | 'es'} */ (base);
  }
  return 'en';
}
