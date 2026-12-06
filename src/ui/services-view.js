import { html, raw } from '../lib/html.js';
import { groupBy } from '../lib/group-by.js';
import { defaultTranslate, renderLevelBadge, renderRegionState } from './common.js';
import { renderIncidentList } from './cloudflare-view.js';
import { isOpen } from './disclosure.js';

/** @typedef {import('../core/types.js').Service} Service */
/** @typedef {import('../core/types.js').ServiceResult} ServiceResult */
/** @typedef {import('../core/types.js').Incident} Incident */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/** @typedef {import('../i18n/translate.js').Translate} Translate */
/** @typedef {Incident[] | 'loading' | 'error'} IncidentsEntry */
/**
 * @typedef {object} CardOptions
 * @property {Translate} [t]
 * @property {Map<string, boolean>} [toggles] what the visitor opened or closed
 * @property {Map<string, IncidentsEntry>} [incidents] loaded incidents, by service id
 * @property {string} [locale]
 * @property {string} [timeZone]
 */

/**
 * The incidents part of a Statuspage card: nothing until requested, then a loading
 * state, an error state with a retry, or the list.
 * @param {IncidentsEntry | undefined} entry
 * @param {{t: Translate, locale?: string, timeZone?: string}} opts
 * @returns {SafeHtml | null}
 */
export function renderServiceIncidents(entry, opts) {
  if (entry === undefined) return null;
  if (entry === 'loading') return renderRegionState('loading', opts.t('incidents.loading'));
  if (entry === 'error') {
    return renderRegionState('error', opts.t('incidents.error'), {
      action: { name: 'retry-incidents', label: opts.t('action.retry') },
    });
  }
  return renderIncidentList(entry, opts);
}

/**
 * One service as an expandable card, closed by default: name and level in the summary;
 * detail, an honestly labelled link and, for Statuspage services, incidents in the body.
 * @param {Service} service
 * @param {ServiceResult} result
 * @param {CardOptions} [opts]
 * @returns {SafeHtml}
 */
export function renderServiceCard(
  service,
  result,
  { t = defaultTranslate, toggles = new Map(), incidents = new Map(), locale, timeZone } = {},
) {
  const id = `service:${service.id}`;
  const open = isOpen(toggles, id, false);
  return html`<details class="service-card" data-disclosure="${id}" data-service="${service.id}" data-level="${result.level}"${open ? raw(' open') : null}>
  <summary class="service-head">
    <h4 class="service-name">${service.name}</h4>
    ${renderLevelBadge(result.level, { t })}
  </summary>
  <div class="service-body">
    <p class="service-detail">${result.detailKey ? t(result.detailKey) : result.detail}</p>
    <a class="service-link" href="${service.link}" target="_blank" rel="noopener noreferrer">${t(service.linkLabel ?? 'link.statusPage')}</a>
    ${
      service.kind === 'statuspage'
        ? html`<div class="service-incidents" data-incidents-for="${service.id}">${renderServiceIncidents(incidents.get(service.id), { t, locale, timeZone })}</div>`
        : null
    }
  </div>
</details>`;
}

/**
 * A category's heading, translated when the dictionary knows it.
 * @param {Translate} t
 * @param {string} category
 */
function categoryLabel(t, category) {
  const key = `category.${category}`;
  const label = t(key);
  return label === key ? category : label;
}

/**
 * Service cards grouped by category, in registry order.
 * @param {Service[]} services
 * @param {ServiceResult[]} results same order as `services`
 * @param {CardOptions} [opts]
 * @returns {SafeHtml}
 */
export function renderServiceGrid(services, results, opts = {}) {
  const t = opts.t ?? defaultTranslate;
  if (services.length === 0) return renderRegionState('empty', t('services.empty'));
  const entries = services.map((service, i) => ({ service, result: results[i] }));
  return html`${groupBy(entries, (e) => e.service.category).map(
    (group) => html`<section class="service-group">
  <h3>${categoryLabel(t, group.name)}</h3>
  <div class="service-grid">${group.items.map((e) => renderServiceCard(e.service, e.result, { ...opts, t }))}</div>
</section>`,
  )}`;
}
