import { html, raw } from '../lib/html.js';
import { formatDateTime } from '../lib/format.js';
import { createTranslator } from '../i18n/translate.js';

/** @typedef {import('../core/types.js').Level} Level */
/** @typedef {import('../core/types.js').LevelTally} LevelTally */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/** @typedef {import('../i18n/translate.js').Translate} Translate */
/** @typedef {{locale?: string, timeZone?: string}} DateOptions */
/** @typedef {{t?: Translate}} TranslateOptions */

/** The translator renderers use when none is given. */
export const defaultTranslate = createTranslator('en');

/**
 * A service category's display name, translated when the dictionary knows it.
 * @param {Translate} t
 * @param {string} category
 * @returns {string}
 */
export function categoryLabel(t, category) {
  const key = `category.${category}`;
  const label = t(key);
  return label === key ? category : label;
}

/**
 * ` lang="en"` for text that comes from a provider in English, such as incident and
 * component names, when the page is in another language, so screen readers pronounce it
 * as English. Nothing on an English page.
 * @param {string | undefined} locale the page language
 * @returns {SafeHtml | null}
 */
export function providerLang(locale) {
  return locale === undefined || locale.startsWith('en') ? null : raw(' lang="en"');
}

/**
 * A count message with its singular form: `${key}One` when `n` is 1, else `key` with `{n}`.
 * @param {Translate} t
 * @param {string} key
 * @param {number} n
 * @returns {string}
 */
export function countLabel(t, key, n) {
  return n === 1 ? t(`${key}One`) : t(key, { n });
}

/**
 * Translates a message whose placeholders hold markup, such as a `<time>` element.
 * The message text is escaped; `SafeHtml` params go in as they are.
 * @param {Translate} t
 * @param {string} key
 * @param {Record<string, unknown>} params
 * @returns {SafeHtml}
 */
export function translateHtml(t, key, params) {
  const parts = t(key).split(/\{(\w+)\}/);
  return html`${parts.map((part, i) =>
    i % 2 === 1 && Object.hasOwn(params, part) ? params[part] : i % 2 === 1 ? `{${part}}` : part,
  )}`;
}

/**
 * A loading, empty or error message for a data region. Only errors use `role="alert"`.
 * The caller passes text that is already translated.
 * @param {'loading' | 'empty' | 'error'} state
 * @param {string} message
 * @param {{action?: {name: string, label: string}}} [opts]
 * @returns {SafeHtml}
 */
export function renderRegionState(state, message, { action } = {}) {
  return html`<div class="region-state" data-state="${state}" role="${state === 'error' ? 'alert' : 'status'}">
  <p>${message}</p>
  ${action ? html`<button type="button" data-action="${action.name}">${action.label}</button>` : null}
</div>`;
}

/**
 * The level as a word. Colour is added by CSS through `data-level`, never on its own.
 * @param {Level} level
 * @param {TranslateOptions} [opts]
 * @returns {SafeHtml}
 */
export function renderLevelBadge(level, { t = defaultTranslate } = {}) {
  return html`<span class="badge" data-level="${level}">${t(`level.${level}`)}</span>`;
}

/** Tally rows in display order: [tally key, message key, data-level]. */
const TALLY_ROWS = [
  ['operational', 'level.operational', 'operational'],
  ['degraded', 'level.degraded', 'degraded'],
  ['outage', 'level.outage', 'outage'],
  ['maintenance', 'level.maintenance', 'maintenance'],
  ['unverified', 'tally.unverified', 'unknown'],
];

/**
 * Counts per level, with "Not verified" last.
 * @param {LevelTally} tally
 * @param {TranslateOptions} [opts]
 * @returns {SafeHtml}
 */
export function renderTally(tally, { t = defaultTranslate } = {}) {
  return html`<dl class="tally">${TALLY_ROWS.map(
    ([key, label, level]) =>
      html`<div class="tally-item"><dt>${t(label)}</dt><dd data-level="${level}"${tally[/** @type {keyof LevelTally} */ (key)] === 0 ? raw(' class="is-zero"') : null}>${tally[/** @type {keyof LevelTally} */ (key)]}</dd></div>`,
  )}</dl>`;
}

/**
 * A `<time>` element for a date, or `null` when the date is missing or invalid, so
 * "Invalid Date" can never reach the page.
 * @param {string | null} value
 * @param {DateOptions} [opts]
 * @returns {SafeHtml | null}
 */
export function renderTime(value, { locale, timeZone } = {}) {
  const text = formatDateTime(value, { locale, timeZone });
  return text === null ? null : html`<time datetime="${value}">${text}</time>`;
}
