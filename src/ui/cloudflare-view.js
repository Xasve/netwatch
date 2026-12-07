import { html, raw } from '../lib/html.js';
import { tallyLevels, worstLevel } from '../core/status.js';
import {
  countLabel,
  defaultTranslate,
  providerLang,
  renderLevelBadge,
  renderRegionState,
  renderTally,
  renderTime,
  translateHtml,
} from './common.js';
import { defaultGroupOpen, isOpen } from './disclosure.js';

/** @typedef {import('../core/types.js').Summary} Summary */
/** @typedef {import('../core/types.js').Component} Component */
/** @typedef {import('../core/types.js').Incident} Incident */
/** @typedef {import('../core/types.js').Maintenance} Maintenance */
/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/** @typedef {import('../i18n/translate.js').Translate} Translate */
/** @typedef {import('./common.js').DateOptions} DateOptions */
/** @typedef {DateOptions & {t: Translate}} ViewOptions */

/** Problem counts in a group summary, most severe first: [tally key, data-level]. */
const GROUP_PROBLEMS = /** @type {const} */ ([
  ['outage', 'outage'],
  ['degraded', 'degraded'],
  ['maintenance', 'maintenance'],
  ['unverified', 'unknown'],
]);

/**
 * "1 outage 2 degraded" for a group, as separate elements; levels with no components are
 * left out.
 * @param {Component[]} items
 * @param {Translate} t
 */
function renderGroupProblems(items, t) {
  const tally = tallyLevels(items.map((c) => c.level));
  return GROUP_PROBLEMS.filter(([key]) => tally[key] > 0).map(
    ([key, level]) =>
      html`<span class="group-problem" data-level="${level}">${countLabel(t, `group.${key}`, tally[key])}</span>`,
  );
}

/** How many scheduled maintenances the overview lists before linking out. */
const MAINTENANCE_SHOWN = 5;

/**
 * @param {string} href
 * @param {unknown} text
 */
const externalLink = (href, text) =>
  html`<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

/** The `open` attribute of a `<details>`, or nothing. */
const openAttribute = (/** @type {boolean} */ open) => (open ? raw(' open') : null);

/**
 * @param {Incident} incident
 * @param {ViewOptions} opts
 */
function renderIncident(incident, opts) {
  const time = renderTime(incident.updatedAt, opts);
  const en = providerLang(opts.locale);
  return html`<li class="incident">
  <p class="incident-name"${en}>${incident.name}</p>
  <p class="incident-status"${en}>${incident.status}</p>
  ${incident.body ? html`<p class="incident-body"${en}>${incident.body}</p>` : null}
  ${time ? html`<p class="incident-updated">${translateHtml(opts.t, 'time.updated', { time })}</p>` : null}
</li>`;
}

/**
 * A list of incidents, or "No active incidents." when there are none.
 * @param {Incident[]} incidents
 * @param {{t?: Translate} & DateOptions} [opts]
 * @returns {SafeHtml}
 */
export function renderIncidentList(incidents, { locale, timeZone, t = defaultTranslate } = {}) {
  const opts = { locale, timeZone, t };
  return incidents.length
    ? html`<ul class="incident-list">${incidents.map((i) => renderIncident(i, opts))}</ul>`
    : html`<p class="none">${t('overview.noIncidents')}</p>`;
}

/**
 * @param {Maintenance} maintenance
 * @param {ViewOptions} opts
 */
function renderMaintenance(maintenance, opts) {
  return html`<li class="maintenance"><span class="maintenance-name"${providerLang(opts.locale)}>${maintenance.name}</span> ${renderTime(maintenance.scheduledFor, opts)}</li>`;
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
    ${
      summary.description
        ? html`<p class="overview-description"${providerLang(locale)}>${summary.description}</p>`
        : html`<p class="overview-description">${t(`level.${level}`)}</p>`
    }
    ${externalLink(statusPageUrl, t('link.statusPage'))}
  </div>
  <p class="overview-count">${countLabel(t, 'overview.monitoring', components.length)}</p>
  ${renderTally(tallyLevels(components.map((c) => c.level)), opts)}
  <section class="incidents">
    <h3>${t('overview.incidents', { n: incidents.length })}</h3>
    ${renderIncidentList(incidents, opts)}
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
  return html`<li class="component" data-component="${component.id}" data-level="${component.level}">
  <span class="component-name"${providerLang(opts.locale)}>${component.name}</span>
  ${renderLevelBadge(component.level, opts)}
  ${time ? html`<span class="component-updated">${translateHtml(opts.t, 'time.updated', { time })}</span>` : null}
</li>`;
}

/**
 * One expandable section per group, or an empty state that offers to clear the filters.
 * Groups start closed, or open under an active search or status filter; `toggles` (what
 * the visitor opened or closed) wins over that. Each summary counts the group's problems.
 * @param {Array<{name: string, items: Component[]}>} groups
 * @param {{t?: Translate, toggles?: Map<string, boolean>, query?: string, filter?: import('../core/types.js').Filter} & DateOptions} [opts]
 * @returns {SafeHtml}
 */
export function renderComponentGroups(
  groups,
  { locale, timeZone, t = defaultTranslate, toggles = new Map(), query = '', filter = 'all' } = {},
) {
  if (groups.length === 0) {
    return renderRegionState('empty', t('components.empty'), {
      action: { name: 'clear-filters', label: t('components.showAll') },
    });
  }
  const opts = { locale, timeZone, t };
  return html`${groups.map((group) => {
    const id = `group:${group.name}`;
    const open = isOpen(toggles, id, defaultGroupOpen({ query, filter }));
    const n = group.items.length;
    return html`<details class="component-group" data-disclosure="${id}"${openAttribute(open)}>
  <summary>
    <h3${providerLang(locale)}>${group.name}</h3>
    <span class="group-count">${countLabel(t, 'group.count', n)}</span>
    ${renderGroupProblems(group.items, t)}
    ${renderLevelBadge(worstLevel(group.items.map((c) => c.level)), opts)}
  </summary>
  <ul class="component-list">${group.items.map((c) => renderComponent(c, opts))}</ul>
</details>`;
  })}`;
}
