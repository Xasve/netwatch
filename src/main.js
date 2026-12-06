// The only module that touches the DOM. Everything it renders comes from the escaped
// `html` templates in src/ui/.
import { CLOUDFLARE_STATUS_PAGE, CLOUDFLARE_SUMMARY_URL, REFRESH_INTERVAL_MS } from './config.js';
import { formatDateTime } from './lib/format.js';
import { groupBy } from './lib/group-by.js';
import { SafeHtml } from './lib/html.js';
import { fetchJson } from './lib/http.js';
import { createRefresher } from './lib/refresher.js';
import { checkServices } from './core/check-service.js';
import { filterComponents } from './core/components.js';
import { tallyLevels } from './core/status.js';
import { parseSummary } from './core/statuspage.js';
import { GAMES, WEB_SERVICES } from './services.js';
import { renderComponentGroups, renderOverview } from './ui/cloudflare-view.js';
import { renderRegionState, renderTally } from './ui/common.js';
import { renderServiceGrid } from './ui/services-view.js';
import { TABS, nextTabIndex, tabFromHash } from './ui/tabs.js';
import { readViewState, writeViewState } from './ui/view-state.js';

/** @typedef {import('./core/types.js').Service} Service */
/** @typedef {import('./core/types.js').Summary} Summary */
/** @typedef {import('./core/types.js').Filter} Filter */

/** @type {{filter: Filter, query: string, summary: Summary | null}} */
const state = { ...readViewState(location.search), summary: null };

const byId = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

const search = /** @type {HTMLInputElement} */ (byId('component-search'));
const refreshButton = byId('refresh-button');

/**
 * Writes rendered markup into a region. Only `SafeHtml` is accepted, so a raw string
 * can never reach `innerHTML` by mistake.
 * @param {string} id
 * @param {SafeHtml} markup
 */
function setHtml(id, markup) {
  if (!(markup instanceof SafeHtml)) throw new TypeError(`#${id}: expected SafeHtml`);
  byId(id).innerHTML = String(markup);
}

function syncFilterControls() {
  for (const button of document.querySelectorAll('[data-filter]')) {
    const filter = /** @type {HTMLElement} */ (button).dataset.filter;
    button.setAttribute('aria-pressed', String(filter === state.filter));
  }
}

function syncUrl() {
  history.replaceState(null, '', (writeViewState(state) || location.pathname) + location.hash);
}

/** @param {string} name */
function selectTab(name) {
  for (const tab of TABS) {
    const selected = tab === name;
    const button = byId(`tab-${tab}`);
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
    byId(`panel-${tab}`).hidden = !selected;
  }
  // A bare hash keeps the query string.
  history.replaceState(null, '', '#' + name);
}

function renderComponents() {
  // While there is no summary, the loading or error state stays on screen.
  if (!state.summary) return;
  const visible = filterComponents(state.summary.components, {
    level: state.filter,
    query: state.query,
  });
  setHtml('cf-components', renderComponentGroups(groupBy(visible, (c) => c.groupName)));
}

async function loadCloudflare() {
  try {
    state.summary = parseSummary(await fetchJson(CLOUDFLARE_SUMMARY_URL));
  } catch {
    state.summary = null;
    setHtml(
      'cf-overview',
      renderRegionState(
        'error',
        'Could not load Cloudflare status. NetWatch retries every 2 minutes.',
        { action: { name: 'refresh', label: 'Try again now' } },
      ),
    );
    setHtml(
      'cf-components',
      renderRegionState(
        'error',
        'Component list unavailable. It returns when Cloudflare status loads.',
      ),
    );
    return;
  }
  setHtml('cf-overview', renderOverview(state.summary, { statusPageUrl: CLOUDFLARE_STATUS_PAGE }));
  renderComponents();
}

/**
 * @param {Service[]} services
 * @param {string} gridId
 * @param {string} tallyId
 */
async function loadServices(services, gridId, tallyId) {
  const results = await checkServices(services);
  setHtml(gridId, renderServiceGrid(services, results));
  setHtml(tallyId, renderTally(tallyLevels(results.map((r) => r.level))));
}

const refresh = createRefresher(async () => {
  // Never set `disabled`: disabling a focused button drops keyboard focus.
  for (const button of document.querySelectorAll('[data-action="refresh"]')) {
    button.setAttribute('aria-busy', 'true');
  }
  refreshButton.textContent = 'Refreshing…';
  try {
    const outcomes = await Promise.allSettled([
      loadCloudflare(),
      loadServices(GAMES, 'games-grid', 'games-tally'),
      loadServices(WEB_SERVICES, 'web-grid', 'web-tally'),
    ]);
    // The loaders handle network failures themselves; anything left is a bug worth seeing.
    for (const outcome of outcomes) {
      if (outcome.status === 'rejected') console.error(outcome.reason);
    }
    byId('last-updated').textContent = `Updated ${formatDateTime(new Date())}`;
  } finally {
    for (const button of document.querySelectorAll('[data-action="refresh"]')) {
      button.removeAttribute('aria-busy');
    }
    refreshButton.textContent = 'Refresh';
  }
});

function clearFilters() {
  state.filter = 'all';
  state.query = '';
  search.value = '';
  syncFilterControls();
  syncUrl();
  renderComponents();
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const target = event.target;

  if (target.closest('[data-action="refresh"]')) {
    refresh();
    return;
  }
  if (target.closest('[data-action="clear-filters"]')) {
    clearFilters();
    return;
  }
  const filterButton = /** @type {HTMLElement | null} */ (target.closest('[data-filter]'));
  if (filterButton) {
    state.filter = /** @type {Filter} */ (filterButton.dataset.filter);
    syncFilterControls();
    syncUrl();
    renderComponents();
    return;
  }
  const tab = /** @type {HTMLElement | null} */ (target.closest('[data-tab]'));
  if (tab) selectTab(/** @type {string} */ (tab.dataset.tab));
});

search.addEventListener('input', () => {
  state.query = search.value;
  syncUrl();
  renderComponents();
});

document.addEventListener('keydown', (event) => {
  if (!(event.target instanceof Element)) return;
  const tab = /** @type {HTMLElement | null} */ (event.target.closest('[data-tab]'));
  if (!tab) return;
  const next = nextTabIndex(
    TABS.indexOf(/** @type {string} */ (tab.dataset.tab)),
    event.key,
    TABS.length,
  );
  if (next === null) return;
  event.preventDefault();
  selectTab(TABS[next]);
  byId(`tab-${TABS[next]}`).focus();
});

window.addEventListener('hashchange', () => selectTab(tabFromHash(location.hash)));

for (const id of [
  'cf-overview',
  'cf-components',
  'games-tally',
  'games-grid',
  'web-tally',
  'web-grid',
]) {
  setHtml(id, renderRegionState('loading', 'Loading…'));
}
syncFilterControls();
search.value = state.query;
selectTab(tabFromHash(location.hash));
refresh();
setInterval(refresh, REFRESH_INTERVAL_MS);
