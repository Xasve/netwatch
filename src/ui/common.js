import { html } from '../lib/html.js';
import { formatDateTime } from '../lib/format.js';
import { LEVEL_LABELS } from '../core/status.js';

/** @typedef {import('../core/types.js').Level} Level */
/** @typedef {import('../core/types.js').LevelTally} LevelTally */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/** @typedef {{locale?: string, timeZone?: string}} DateOptions */

/**
 * A loading, empty or error message for a data region. Only errors use `role="alert"`.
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
 * @returns {SafeHtml}
 */
export function renderLevelBadge(level) {
  return html`<span class="badge" data-level="${level}">${LEVEL_LABELS[level]}</span>`;
}

/** Tally rows in display order: [tally key, label, data-level]. */
const TALLY_ROWS = [
  ['operational', 'Operational', 'operational'],
  ['degraded', 'Degraded', 'degraded'],
  ['outage', 'Outage', 'outage'],
  ['maintenance', 'Maintenance', 'maintenance'],
  ['unverified', 'Not verified', 'unknown'],
];

/**
 * Counts per level, with "Not verified" last.
 * @param {LevelTally} tally
 * @returns {SafeHtml}
 */
export function renderTally(tally) {
  return html`<dl class="tally">${TALLY_ROWS.map(
    ([key, label, level]) =>
      html`<div class="tally-item"><dt>${label}</dt><dd data-level="${level}">${tally[/** @type {keyof LevelTally} */ (key)]}</dd></div>`,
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
