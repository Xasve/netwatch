import { html } from '../lib/html.js';
import { groupBy } from '../lib/group-by.js';
import { renderLevelBadge, renderRegionState } from './common.js';

/** @typedef {import('../core/types.js').Service} Service */
/** @typedef {import('../core/types.js').ServiceResult} ServiceResult */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */

/**
 * One service: name, level, detail and an honestly labelled link.
 * @param {Service} service
 * @param {ServiceResult} result
 * @returns {SafeHtml}
 */
export function renderServiceCard(service, result) {
  return html`<article class="service-card" data-service="${service.id}" data-level="${result.level}">
  <div class="service-head">
    <h4 class="service-name">${service.name}</h4>
    ${renderLevelBadge(result.level)}
  </div>
  <p class="service-detail">${result.detail}</p>
  <a class="service-link" href="${service.link}" target="_blank" rel="noopener noreferrer">${service.linkLabel ?? 'Official status page'}</a>
</article>`;
}

/**
 * Service cards grouped by category, in registry order.
 * @param {Service[]} services
 * @param {ServiceResult[]} results same order as `services`
 * @returns {SafeHtml}
 */
export function renderServiceGrid(services, results) {
  if (services.length === 0) return renderRegionState('empty', 'No services configured.');
  const entries = services.map((service, i) => ({ service, result: results[i] }));
  return html`${groupBy(entries, (e) => e.service.category).map(
    (group) => html`<section class="service-group">
  <h3>${group.name}</h3>
  <div class="service-grid">${group.items.map((e) => renderServiceCard(e.service, e.result))}</div>
</section>`,
  )}`;
}
