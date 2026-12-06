import { html } from '../lib/html.js';
import { LEVEL_LABELS, tallyLevels } from '../core/status.js';
import { renderLevelBadge, renderRegionState, renderTally, renderTime } from './common.js';

/** @typedef {import('../core/types.js').Summary} Summary */
/** @typedef {import('../core/types.js').Component} Component */
/** @typedef {import('../core/types.js').Incident} Incident */
/** @typedef {import('../core/types.js').Maintenance} Maintenance */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/** @typedef {import('./common.js').DateOptions} DateOptions */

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
 * @param {DateOptions} dates
 */
function renderIncident(incident, dates) {
  const time = renderTime(incident.updatedAt, dates);
  return html`<li class="incident">
  <p class="incident-name">${incident.name}</p>
  <p class="incident-status">${incident.status}</p>
  ${incident.body ? html`<p class="incident-body">${incident.body}</p>` : null}
  ${time ? html`<p class="incident-updated">Updated ${time}</p>` : null}
</li>`;
}

/**
 * @param {Maintenance} maintenance
 * @param {DateOptions} dates
 */
function renderMaintenance(maintenance, dates) {
  return html`<li class="maintenance"><span class="maintenance-name">${maintenance.name}</span> ${renderTime(maintenance.scheduledFor, dates)}</li>`;
}

/**
 * The Cloudflare overview: overall level, official link, component count and tally,
 * active incidents and scheduled maintenance.
 * @param {Summary} summary
 * @param {{statusPageUrl: string} & DateOptions} opts
 * @returns {SafeHtml}
 */
export function renderOverview(summary, { statusPageUrl, locale, timeZone }) {
  const dates = { locale, timeZone };
  const { level, incidents, maintenances, components } = summary;
  const hidden = maintenances.length - MAINTENANCE_SHOWN;

  return html`<div class="overview" data-level="${level}">
  <div class="overview-status">
    ${renderLevelBadge(level)}
    <p class="overview-description">${summary.description || LEVEL_LABELS[level]}</p>
    ${externalLink(statusPageUrl, 'Official status page')}
  </div>
  <p class="overview-count">Monitoring ${components.length} components</p>
  ${renderTally(tallyLevels(components.map((c) => c.level)))}
  <section class="incidents">
    <h3>Active incidents (${incidents.length})</h3>
    ${
      incidents.length
        ? html`<ul class="incident-list">${incidents.map((i) => renderIncident(i, dates))}</ul>`
        : html`<p class="none">No active incidents.</p>`
    }
  </section>
  <section class="maintenances">
    <h3>Scheduled maintenance (${maintenances.length})</h3>
    ${
      maintenances.length
        ? html`<ul class="maintenance-list">${maintenances
            .slice(0, MAINTENANCE_SHOWN)
            .map((m) => renderMaintenance(m, dates))}</ul>`
        : html`<p class="none">No scheduled maintenance.</p>`
    }
    ${hidden > 0 ? html`<p class="more">${externalLink(statusPageUrl, `${hidden} more on the official status page`)}</p>` : null}
  </section>
</div>`;
}

/**
 * @param {Component} component
 * @param {DateOptions} dates
 */
function renderComponent(component, dates) {
  const time = renderTime(component.updatedAt, dates);
  return html`<li class="component" data-level="${component.level}">
  <span class="component-name">${component.name}</span>
  ${renderLevelBadge(component.level)}
  ${time ? html`<span class="component-updated">Updated ${time}</span>` : null}
</li>`;
}

/**
 * One section per group, or an empty state that offers to clear the filters.
 * @param {Array<{name: string, items: Component[]}>} groups
 * @param {DateOptions} [opts]
 * @returns {SafeHtml}
 */
export function renderComponentGroups(groups, { locale, timeZone } = {}) {
  if (groups.length === 0) {
    return renderRegionState('empty', 'No components match this filter and search.', {
      action: { name: 'clear-filters', label: 'Show all components' },
    });
  }
  const dates = { locale, timeZone };
  return html`${groups.map(
    (group) => html`<section class="component-group">
  <h3>${group.name}</h3>
  <ul class="component-list">${group.items.map((c) => renderComponent(c, dates))}</ul>
</section>`,
  )}`;
}
