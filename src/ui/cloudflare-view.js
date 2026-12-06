import { html } from '../lib/html.js';
import { tallyLevels } from '../core/status.js';
import {
  defaultTranslate,
  renderLevelBadge,
  renderRegionState,
  renderTally,
  renderTime,
  translateHtml,
} from './common.js';

/** @typedef {import('../core/types.js').Summary} Summary */
/** @typedef {import('../core/types.js').Component} Component */
/** @typedef {import('../core/types.js').Incident} Incident */
/** @typedef {import('../core/types.js').Maintenance} Maintenance */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/** @typedef {import('../i18n/translate.js').Translate} Translate */
/** @typedef {import('./common.js').DateOptions} DateOptions */
/** @typedef {DateOptions & {t: Translate}} ViewOptions */

/** How many scheduled maintenances the overview lists before linking out. */
const MAINTENANCE_SHOWN = 5;

/**
 * @param {string} href
 * @param {unknown} text
 */
const externalLink = (href, text) =>
  html`<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

/**
 * @param {Incident} incident
 * @param {ViewOptions} opts
 */
function renderIncident(incident, opts) {
  const time = renderTime(incident.updatedAt, opts);
  return html`<li class="incident">
  <p class="incident-name">${incident.name}</p>
  <p class="incident-status">${incident.status}</p>
  ${incident.body ? html`<p class="incident-body">${incident.body}</p>` : null}
  ${time ? html`<p class="incident-updated">${translateHtml(opts.t, 'time.updated', { time })}</p>` : null}
</li>`;
}

/**
 * @param {Maintenance} maintenance
 * @param {ViewOptions} opts
 */
function renderMaintenance(maintenance, opts) {
  return html`<li class="maintenance"><span class="maintenance-name">${maintenance.name}</span> ${renderTime(maintenance.scheduledFor, opts)}</li>`;
}

/**
 * The Cloudflare overview: overall level, official link, component count and tally,
 * active incidents and scheduled maintenance. Provider text is shown as received.
 * @param {Summary} summary
 * @param {{statusPageUrl: string, t?: Translate} & DateOptions} opts
 * @returns {SafeHtml}
 */
export function renderOverview(summary, { statusPageUrl, locale, timeZone, t = defaultTranslate }) {
  const opts = { locale, timeZone, t };
  const { level, incidents, maintenances, components } = summary;
  const hidden = maintenances.length - MAINTENANCE_SHOWN;

  return html`<div class="overview" data-level="${level}">
  <div class="overview-status">
    ${renderLevelBadge(level, opts)}
    <p class="overview-description">${summary.description || t(`level.${level}`)}</p>
    ${externalLink(statusPageUrl, t('link.statusPage'))}
  </div>
  <p class="overview-count">${t('overview.monitoring', { n: components.length })}</p>
  ${renderTally(tallyLevels(components.map((c) => c.level)), opts)}
  <section class="incidents">
    <h3>${t('overview.incidents', { n: incidents.length })}</h3>
    ${
      incidents.length
        ? html`<ul class="incident-list">${incidents.map((i) => renderIncident(i, opts))}</ul>`
        : html`<p class="none">${t('overview.noIncidents')}</p>`
    }
  </section>
  <section class="maintenances">
    <h3>${t('overview.maintenance', { n: maintenances.length })}</h3>
    ${
      maintenances.length
        ? html`<ul class="maintenance-list">${maintenances
            .slice(0, MAINTENANCE_SHOWN)
            .map((m) => renderMaintenance(m, opts))}</ul>`
        : html`<p class="none">${t('overview.noMaintenance')}</p>`
    }
    ${hidden > 0 ? html`<p class="more">${externalLink(statusPageUrl, t('overview.moreMaintenance', { n: hidden }))}</p>` : null}
  </section>
</div>`;
}

/**
 * @param {Component} component
 * @param {ViewOptions} opts
 */
function renderComponent(component, opts) {
  const time = renderTime(component.updatedAt, opts);
  return html`<li class="component" data-level="${component.level}">
  <span class="component-name">${component.name}</span>
  ${renderLevelBadge(component.level, opts)}
  ${time ? html`<span class="component-updated">${translateHtml(opts.t, 'time.updated', { time })}</span>` : null}
</li>`;
}

/**
 * One section per group, or an empty state that offers to clear the filters.
 * @param {Array<{name: string, items: Component[]}>} groups
 * @param {{t?: Translate} & DateOptions} [opts]
 * @returns {SafeHtml}
 */
export function renderComponentGroups(groups, { locale, timeZone, t = defaultTranslate } = {}) {
  if (groups.length === 0) {
    return renderRegionState('empty', t('components.empty'), {
      action: { name: 'clear-filters', label: t('components.showAll') },
    });
  }
  const opts = { locale, timeZone, t };
  return html`${groups.map(
    (group) => html`<section class="component-group">
  <h3>${group.name}</h3>
  <ul class="component-list">${group.items.map((c) => renderComponent(c, opts))}</ul>
</section>`,
  )}`;
}
