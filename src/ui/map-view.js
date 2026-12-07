import { html, raw } from '../lib/html.js';
import { WORLD_PATH } from '../data/world-path.js';
import { countLabel, defaultTranslate, providerLang, renderLevelBadge } from './common.js';

/** @typedef {import('../core/map.js').Marker} Marker */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/** @typedef {import('../i18n/translate.js').Translate} Translate */

/** Levels shown in the legend, in tally order. */
const LEGEND = /** @type {const} */ (['operational', 'degraded', 'outage', 'maintenance']);

/**
 * @param {Marker} marker
 * @param {Set<string> | null} highlight
 */
function renderMarker(marker, highlight) {
  const dim = highlight !== null && !highlight.has(marker.id) ? raw(' data-dim="true"') : null;
  const r = marker.level === 'operational' ? 1.3 : 2.4;
  return html`<circle data-marker="${marker.id}" data-level="${marker.level}"${dim} cx="${marker.x}" cy="${marker.y}" r="${r}" />`;
}

/**
 * The world map of data centers. Markers are coloured by level through CSS; the legend
 * names each colour, and the markers are not focusable because the list below holds the
 * same data. With `highlight`, markers outside it are dimmed.
 * @param {{markers: Marker[], unplaced: number}} model
 * @param {{t?: Translate, highlight?: Set<string> | null}} [opts]
 * @returns {SafeHtml}
 */
export function renderMap({ markers, unplaced }, { t = defaultTranslate, highlight = null } = {}) {
  return html`<figure class="map">
  <svg viewBox="0 0 360 180" role="img">
    <title>${countLabel(t, 'map.title', markers.length)}</title>
    <path class="map-land" d="${WORLD_PATH}" />
    ${markers.map((m) => renderMarker(m, highlight))}
  </svg>
  <figcaption>
    <ul class="map-legend">${LEGEND.map((level) => html`<li data-level="${level}">${t(`level.${level}`)}</li>`)}</ul>
    ${unplaced > 0 ? html`<p class="map-unplaced">${countLabel(t, 'map.unplaced', unplaced)}</p>` : null}
  </figcaption>
</figure>`;
}

/**
 * The tooltip for a marker: the data center's name and its level.
 * @param {Marker} marker
 * @param {{t?: Translate, locale?: string}} [opts]
 * @returns {SafeHtml}
 */
export function renderMarkerTooltip(marker, { t = defaultTranslate, locale } = {}) {
  return html`<span class="map-tooltip-name"${providerLang(locale)}>${marker.name}</span> ${renderLevelBadge(marker.level, { t })}`;
}
