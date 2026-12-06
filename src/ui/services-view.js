import { html } from '../lib/html.js';
import { groupBy } from '../lib/group-by.js';
import { defaultTranslate, renderLevelBadge, renderRegionState } from './common.js';

/** @typedef {import('../core/types.js').Service} Service */
/** @typedef {import('../core/types.js').ServiceResult} ServiceResult */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/** @typedef {import('../i18n/translate.js').Translate} Translate */

/**
 * One service: name, level, detail and an honestly labelled link.
 * @param {Service} service
 * @param {ServiceResult} result
 * @param {{t?: Translate}} [opts]
 * @returns {SafeHtml}
 */
export function renderServiceCard(service, result, { t = defaultTranslate } = {}) {
  return html`<article class="service-card" data-service="${service.id}" data-level="${result.level}">
  <div class="service-head">
    <h4 class="service-name">${service.name}</h4>
    ${renderLevelBadge(result.level, { t })}
  </div>
  <p class="service-detail">${result.detailKey ? t(result.detailKey) : result.detail}</p>
  <a class="service-link" href="${service.link}" target="_blank" rel="noopener noreferrer">${t(service.linkLabel ?? 'link.statusPage')}</a>
</article>`;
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
 * @param {{t?: Translate}} [opts]
 * @returns {SafeHtml}
 */
export function renderServiceGrid(services, results, { t = defaultTranslate } = {}) {
  if (services.length === 0) return renderRegionState('empty', t('services.empty'));
  const entries = services.map((service, i) => ({ service, result: results[i] }));
  return html`${groupBy(entries, (e) => e.service.category).map(
    (group) => html`<section class="service-group">
  <h3>${categoryLabel(t, group.name)}</h3>
  <div class="service-grid">${group.items.map((e) => renderServiceCard(e.service, e.result, { t }))}</div>
</section>`,
  )}`;
}
