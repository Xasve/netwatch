// The only module that touches the DOM. Everything it renders comes from the escaped
// `html` templates in src/ui/.
import { CLOUDFLARE_STATUS_PAGE, CLOUDFLARE_SUMMARY_URL, REFRESH_INTERVAL_MS } from './config.js';
import { formatDateTime } from './lib/format.js';
import { groupBy } from './lib/group-by.js';
import { SafeHtml, raw } from './lib/html.js';
import { fetchJson } from './lib/http.js';
import { readPref, writePref } from './lib/prefs.js';
import { createRefresher, isStale } from './lib/refresher.js';
import { checkServices } from './core/check-service.js';
import { filterComponents } from './core/components.js';
import { buildMarkers, nearestMarker, parsePopCode } from './core/map.js';
import { tallyLevels } from './core/status.js';
import { incidentsUrl, parseIncidents, parseSummary } from './core/statuspage.js';
import { POP_COORDS } from './data/pop-coords.js';
import { createTranslator, detectLanguage } from './i18n/translate.js';
import { GAMES, WEB_SERVICES } from './services.js';
import { renderComponentGroups, renderOverview } from './ui/cloudflare-view.js';
import { categoryLabel, renderRegionState, renderTally } from './ui/common.js';
import { renderMap, renderMarkerTooltip } from './ui/map-view.js';
import {
  buildPaletteItems,
  paletteStatusKey,
  renderPaletteOptions,
  searchPalette,
} from './ui/palette.js';
import { renderServiceGrid, renderServiceIncidents } from './ui/services-view.js';
import { shortcutFor, singleKeysOn } from './ui/shortcuts.js';
import { TABS, nextTabIndex, tabFromHash } from './ui/tabs.js';
import { THEMES, resolveTheme, toggleTheme } from './ui/theme.js';
import { readViewState, writeViewState } from './ui/view-state.js';

/** @typedef {import('./core/types.js').Service} Service */
/** @typedef {import('./core/types.js').ServiceResult} ServiceResult */
/** @typedef {import('./core/types.js').Summary} Summary */
/** @typedef {import('./core/types.js').Filter} Filter */
/** @typedef {import('./ui/services-view.js').IncidentsEntry} IncidentsEntry */
/** @typedef {import('./ui/palette.js').PaletteItem} PaletteItem */

const state = {
  ...readViewState(location.search),
  /** @type {Summary | null} */
  summary: null,
  cloudflareFailed: false,
  /** @type {ServiceResult[] | null} */
  games: null,
  /** @type {ServiceResult[] | null} */
  web: null,
  /** @type {Date | null} */
  updatedAt: null,
  refreshing: false,
  /** What the visitor opened or closed, by `data-disclosure` id. Survives refreshes. */
  toggles: /** @type {Map<string, boolean>} */ (new Map()),
  /** Incidents of opened Statuspage cards, by service id. Cleared on every refresh. */
  incidents: /** @type {Map<string, IncidentsEntry>} */ (new Map()),
};

let lang = detectLanguage({
  stored: readPref('netwatch.lang'),
  navigatorLanguages: navigator.languages,
});
let t = createTranslator(lang);
const viewOptions = () => ({ t, locale: lang });

const darkScheme = matchMedia('(prefers-color-scheme: dark)');
/** Whether the visitor picked a theme; until then the page follows the system. */
let themeChosen = THEMES.includes(/** @type {any} */ (readPref('netwatch.theme')));
let theme = resolveTheme(readPref('netwatch.theme'), darkScheme.matches);

const byId = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

const search = /** @type {HTMLInputElement} */ (byId('component-search'));
const refreshButton = byId('refresh-button');
const languageButton = /** @type {HTMLElement} */ (
  document.querySelector('[data-action="toggle-language"]')
);
const themeButton = /** @type {HTMLElement} */ (
  document.querySelector('[data-action="toggle-theme"]')
);
const palette = /** @type {HTMLDialogElement} */ (byId('palette'));
const paletteInput = /** @type {HTMLInputElement} */ (byId('palette-input'));

/** What the palette can jump to, its current matches and the highlighted match. */
const paletteState = {
  /** @type {PaletteItem[]} */
  items: [],
  /** @type {PaletteItem[]} */
  results: [],
  active: 0,
};

/** Whether `/` and 1 to 3 work. The visitor can turn them off in the palette. */
let singleKeys = singleKeysOn(readPref('netwatch.shortcuts'));

const platform = /** @type {any} */ (navigator).userAgentData?.platform ?? navigator.platform;
const IS_MAC = /mac/i.test(platform);

const SERVICES_BY_ID = new Map([...GAMES, ...WEB_SERVICES].map((s) => [s.id, s]));

/** The service regions: which registry fills which grid and tally. */
const SERVICE_REGIONS = /** @type {const} */ ([
  { key: 'games', services: GAMES, gridId: 'games-grid', tallyId: 'games-tally' },
  { key: 'web', services: WEB_SERVICES, gridId: 'web-grid', tallyId: 'web-tally' },
]);

/**
 * A selector that finds "the same control" again after a re-render, or `null`.
 * @param {Element} element
 */
function focusKey(element) {
  const parent = /** @type {HTMLElement | null} */ (element.parentElement);
  if (element.tagName === 'SUMMARY' && parent?.dataset.disclosure !== undefined) {
    return `[data-disclosure="${CSS.escape(parent.dataset.disclosure)}"] > summary`;
  }
  const card = /** @type {HTMLElement | null} */ (element.closest('[data-disclosure]'));
  if (element.hasAttribute('data-service-link') && card) {
    return `[data-disclosure="${CSS.escape(String(card.dataset.disclosure))}"] [data-service-link]`;
  }
  // The overview's links: both lead to the status page, so focus on "N more" may land on
  // the first one, but it stays in the overview instead of jumping to the header.
  const href = element.getAttribute('href');
  if (element.tagName === 'A' && href !== null) return `a[href="${CSS.escape(href)}"]`;
  const action = element.getAttribute('data-action');
  if (action === null) return null;
  const owner = /** @type {HTMLElement | null} */ (element.closest('[data-incidents-for]'));
  const scope = owner
    ? `[data-incidents-for="${CSS.escape(String(owner.dataset.incidentsFor))}"] `
    : '';
  return `${scope}[data-action="${CSS.escape(action)}"]`;
}

/** The markup last written to each region. */
const written = /** @type {WeakMap<HTMLElement, string>} */ (new WeakMap());

/**
 * Records, on each `<details data-disclosure>` just rendered, whether it is open. The
 * `toggle` listener compares against it to tell the browser's own changes (find in page)
 * from the ones a re-render or a click already accounts for.
 * @param {HTMLElement} root
 */
function markKnownOpen(root) {
  for (const details of root.querySelectorAll('[data-disclosure]')) {
    details.setAttribute(
      'data-known-open',
      String(/** @type {HTMLDetailsElement} */ (details).open),
    );
  }
}

/**
 * Writes rendered markup into a region. Only `SafeHtml` is accepted, so a raw string
 * can never reach `innerHTML` by mistake.
 * - Markup identical to the last write is skipped, so an unchanged error alert is not
 *   announced again on every refresh, and nothing under the visitor moves.
 * - When focus was inside the region, it moves to the same control in the new markup, or
 *   else to `fallback`, never to <body>. Restoring focus never scrolls the page.
 * @param {HTMLElement} region
 * @param {SafeHtml} markup
 * @param {HTMLElement | null} [fallback]
 * @returns {boolean} whether the region changed
 */
function replaceHtml(region, markup, fallback = null) {
  if (!(markup instanceof SafeHtml)) throw new TypeError('expected SafeHtml');
  const text = String(markup);
  if (written.get(region) === text) return false;
  const active = document.activeElement;
  const hadFocus = active !== null && active !== region && region.contains(active);
  const key = hadFocus ? focusKey(active) : null;
  region.innerHTML = text;
  written.set(region, text);
  markKnownOpen(region);
  if (!hadFocus) return true;
  const again = key === null ? null : /** @type {HTMLElement | null} */ (region.querySelector(key));
  (again ?? fallback)?.focus({ preventScroll: true });
  return true;
}

/**
 * @param {string} id
 * @param {SafeHtml} markup
 * @param {HTMLElement | null} [fallback]
 */
const setHtml = (id, markup, fallback = null) => replaceHtml(byId(id), markup, fallback);

const loadingState = () => renderRegionState('loading', t('state.loading'));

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

function renderHeaderStatus() {
  refreshButton.textContent = t(state.refreshing ? 'header.refreshing' : 'header.refresh');
  byId('last-updated').textContent = state.updatedAt
    ? t('header.lastUpdated', { time: String(formatDateTime(state.updatedAt, { locale: lang })) })
    : t('state.loading');
}

/**
 * Tells screen readers the update time after a refresh the visitor asked for; the 2-minute
 * refreshes stay silent. Emptying the status first makes a second refresh within the same
 * minute, which writes the same text, still get announced.
 */
function announceUpdated() {
  const status = byId('refresh-status');
  status.textContent = '';
  setTimeout(() => {
    status.textContent = byId('last-updated').textContent;
  }, 100);
}

/** Applies the language to <html lang>, every `data-i18n` element and the header. */
function applyStaticText() {
  document.documentElement.lang = lang;
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(
      /** @type {string} */ (/** @type {HTMLElement} */ (element).dataset.i18n),
    );
  }
  for (const element of document.querySelectorAll('[data-i18n-attr]')) {
    const pairs = /** @type {string} */ (/** @type {HTMLElement} */ (element).dataset.i18nAttr);
    for (const pair of pairs.split(';')) {
      const [attribute, key] = pair.split(':');
      element.setAttribute(attribute.trim(), t(key.trim()));
    }
  }
  const other = lang === 'en' ? 'es' : 'en';
  // The visible name is the accessible name (WCAG 2.5.3), in its own language.
  languageButton.textContent = t('header.switchLanguage');
  languageButton.lang = other;
  renderHeaderStatus();
  renderSingleKeysControl();
}

/** The palette's help line and its switch follow whether single-key shortcuts are on. */
function renderSingleKeysControl() {
  byId('palette-help-text').textContent = t(singleKeys ? 'palette.help' : 'palette.helpOff');
  const button = /** @type {HTMLElement} */ (
    document.querySelector('[data-action="toggle-single-keys"]')
  );
  button.textContent = t(singleKeys ? 'palette.singleKeysOff' : 'palette.singleKeysOn');
}

function toggleSingleKeys() {
  singleKeys = !singleKeys;
  writePref('netwatch.shortcuts', singleKeys ? 'on' : 'off');
  renderSingleKeysControl();
}

/** The markers on the map, by component id, for the tooltip and clicks. */
let markersById = /** @type {Map<string, import('./core/map.js').Marker>} */ (new Map());
/** The markers a filter or search left undimmed, or `null` when none is active. */
let mapHighlight = /** @type {Set<string> | null} */ (null);

/**
 * Draws the map. Only data centers (names that end in an IATA code) are mapped, so
 * "not shown" counts data centers without coordinates, not services such as "API".
 * @param {Summary} summary
 * @param {Set<string> | null} highlight
 */
function renderMapRegion(summary, highlight) {
  const model = buildMarkers(
    summary.components.filter((c) => parsePopCode(c.name) !== null),
    POP_COORDS,
  );
  markersById = new Map(model.markers.map((m) => [m.id, m]));
  mapHighlight = highlight;
  // The marker under the tooltip may be gone or changed.
  if (setHtml('cf-map', renderMap(model, { t, highlight }))) hideTooltip();
}

/** @param {SafeHtml} markup a loading or error state for the map */
function renderMapState(markup) {
  markersById = new Map();
  mapHighlight = null;
  hideTooltip();
  setHtml('cf-map', markup);
}

function renderComponents() {
  // While there is no summary, the loading or error state stays on screen.
  if (!state.summary) return;
  const visible = filterComponents(state.summary.components, {
    level: state.filter,
    query: state.query,
  });
  const filtered = state.filter !== 'all' || state.query.trim() !== '';
  renderMapRegion(state.summary, filtered ? new Set(visible.map((c) => c.id)) : null);
  setHtml(
    'cf-components',
    renderComponentGroups(
      groupBy(visible, (c) => c.groupName),
      { ...viewOptions(), toggles: state.toggles, query: state.query, filter: state.filter },
    ),
    search,
  );
}

function renderCloudflare() {
  if (state.summary) {
    setHtml(
      'cf-overview',
      renderOverview(state.summary, { statusPageUrl: CLOUDFLARE_STATUS_PAGE, ...viewOptions() }),
      refreshButton,
    );
    renderComponents();
  } else if (state.cloudflareFailed) {
    setHtml(
      'cf-overview',
      renderRegionState('error', t('cloudflare.error'), {
        action: { name: 'refresh', label: t('action.retry') },
      }),
      refreshButton,
    );
    setHtml('cf-components', renderRegionState('error', t('components.error')), search);
    renderMapState(renderRegionState('error', t('map.error')));
  } else {
    setHtml('cf-overview', loadingState(), refreshButton);
    renderMapState(loadingState());
    setHtml('cf-components', loadingState(), search);
  }
}

/** @param {(typeof SERVICE_REGIONS)[number]} region */
function renderServiceRegion({ key, services, gridId, tallyId }) {
  const results = state[key];
  if (!results) {
    setHtml(gridId, loadingState());
    setHtml(tallyId, loadingState());
    return;
  }
  setHtml(
    gridId,
    renderServiceGrid(services, results, {
      ...viewOptions(),
      toggles: state.toggles,
      incidents: state.incidents,
    }),
  );
  setHtml(tallyId, renderTally(tallyLevels(results.map((r) => r.level)), viewOptions()));
}

/** Re-renders every region from the data already in `state`. Never refetches. */
function renderAll() {
  renderCloudflare();
  for (const region of SERVICE_REGIONS) renderServiceRegion(region);
}

async function loadCloudflare() {
  try {
    state.summary = parseSummary(await fetchJson(CLOUDFLARE_SUMMARY_URL));
    state.cloudflareFailed = false;
  } catch {
    state.summary = null;
    state.cloudflareFailed = true;
  }
  renderCloudflare();
  if (palette.open) rebuildPalette();
}

/** @param {(typeof SERVICE_REGIONS)[number]} region */
async function loadServiceRegion(region) {
  state[region.key] = await checkServices([...region.services]);
  renderServiceRegion(region);
}

/** @param {string} id */
function renderIncidentsFor(id) {
  const region = /** @type {HTMLElement | null} */ (
    document.querySelector(`[data-incidents-for="${CSS.escape(id)}"]`)
  );
  if (!region) return;
  const card = region.closest('[data-disclosure]');
  const markup = renderServiceIncidents(state.incidents.get(id), viewOptions()) ?? raw('');
  replaceHtml(region, markup, /** @type {HTMLElement | null} */ (card?.querySelector('summary')));
}

/** The latest incidents request per service; answers to older requests are dropped. */
const incidentLoads = /** @type {Map<string, symbol>} */ (new Map());

/**
 * Loads the unresolved incidents of a Statuspage service into its card. With `quiet`, what
 * the card shows stays until the answer arrives (used by refreshes).
 * @param {Service} service
 * @param {{quiet?: boolean}} [opts]
 */
async function loadIncidents(service, { quiet = false } = {}) {
  const request = Symbol(service.id);
  incidentLoads.set(service.id, request);
  if (!quiet || !state.incidents.has(service.id)) {
    state.incidents.set(service.id, 'loading');
    renderIncidentsFor(service.id);
  }
  /** @type {IncidentsEntry} */
  let entry;
  try {
    entry = parseIncidents(await fetchJson(incidentsUrl(/** @type {string} */ (service.api))));
  } catch {
    entry = 'error';
  }
  if (incidentLoads.get(service.id) !== request) return;
  state.incidents.set(service.id, entry);
  renderIncidentsFor(service.id);
}

/**
 * Records that the visitor or the browser opened or closed a card or group, and loads the
 * incidents of a Statuspage card that opens.
 * @param {HTMLElement} details a `<details data-disclosure>`
 * @param {boolean} open
 */
function recordToggle(details, open) {
  const id = String(details.dataset.disclosure);
  state.toggles.set(id, open);
  details.setAttribute('data-known-open', String(open));
  const service = id.startsWith('service:') ? SERVICES_BY_ID.get(id.slice(8)) : undefined;
  if (open && service?.kind === 'statuspage' && !state.incidents.has(service.id)) {
    loadIncidents(service);
  }
}

/** Statuspage services whose card the visitor has open. */
const openStatuspageCards = () =>
  [...SERVICES_BY_ID.values()].filter(
    (s) => s.kind === 'statuspage' && state.toggles.get(`service:${s.id}`) === true,
  );

/** @param {boolean} busy */
function setBusy(busy) {
  for (const button of document.querySelectorAll('[data-action="refresh"]')) {
    if (busy) button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');
  }
}

const refresh = createRefresher(async () => {
  // Never set `disabled`: disabling a focused button drops keyboard focus.
  state.refreshing = true;
  setBusy(true);
  renderHeaderStatus();
  try {
    // Closed cards load fresh incidents when they open again; open ones reload quietly.
    for (const id of state.incidents.keys()) {
      if (state.toggles.get(`service:${id}`) !== true) state.incidents.delete(id);
    }
    const outcomes = await Promise.allSettled([
      loadCloudflare(),
      ...SERVICE_REGIONS.map(loadServiceRegion),
      ...openStatuspageCards().map((service) => loadIncidents(service, { quiet: true })),
    ]);
    // The loaders handle network failures themselves; anything left is a bug worth seeing.
    for (const outcome of outcomes) {
      if (outcome.status === 'rejected') console.error(outcome.reason);
    }
    state.updatedAt = new Date();
  } finally {
    state.refreshing = false;
    setBusy(false);
    renderHeaderStatus();
  }
});

/**
 * Filters the list to one data center and opens its group. The code is searched with its
 * brackets, as it appears in the name: a bare "RIC" would also match "America" and "Africa".
 * @param {import('./core/map.js').Marker} marker
 */
function showLocation(marker) {
  const component = state.summary?.components.find((c) => c.id === marker.id);
  if (component) state.toggles.set(`group:${component.groupName}`, true);
  state.filter = 'all';
  state.query = `(${marker.code})`;
  search.value = state.query;
  syncFilterControls();
  syncUrl();
  renderComponents();
  byId('cf-components').scrollIntoView({ block: 'start' });
}

/**
 * Puts the tooltip next to the pointer, inside the map's box.
 * @param {HTMLElement} tooltip
 * @param {PointerEvent} event
 */
function placeTooltip(tooltip, event) {
  const box = /** @type {HTMLElement} */ (tooltip.parentElement).getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  const width = tooltip.offsetWidth;
  const left = x + 12 + width > box.width ? x - 12 - width : x + 12;
  tooltip.style.left = `${Math.max(0, left)}px`;
  tooltip.style.top = `${y + 12}px`;
}

const markerAt = (/** @type {EventTarget | null} */ target) =>
  target instanceof Element ? target.closest('[data-marker]') : null;

/**
 * The marker a click on the map means: the one under the pointer, or else the nearest one
 * within 12 px, since most dots are under 3 px wide on a phone. Dimmed markers take no
 * pointer (see app.css), so they only count when nothing lit is near. A hollow ring's
 * centre is reached the same way.
 * @param {MouseEvent} event
 */
function markerForClick(event) {
  const hit = markersById.get(String(markerAt(event.target)?.getAttribute('data-marker')));
  const svg = event.target instanceof Element ? event.target.closest('#cf-map svg') : null;
  const toMap = svg instanceof SVGSVGElement ? svg.getScreenCTM()?.inverse() : null;
  if (hit || !toMap) return hit;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(toMap);
  const radius = 12 * toMap.a;
  const all = [...markersById.values()];
  const lit = mapHighlight ? all.filter((m) => mapHighlight?.has(m.id)) : all;
  return nearestMarker(lit, point, radius) ?? nearestMarker(all, point, radius) ?? undefined;
}

/** Pending hide of the tooltip after the pointer leaves a marker. */
let tooltipTimer = 0;

function hideTooltip() {
  clearTimeout(tooltipTimer);
  byId('map-tooltip').hidden = true;
}

byId('cf-map').addEventListener('pointerover', (event) => {
  const marker = markersById.get(String(markerAt(event.target)?.getAttribute('data-marker')));
  if (!marker) return;
  clearTimeout(tooltipTimer);
  const tooltip = byId('map-tooltip');
  replaceHtml(tooltip, renderMarkerTooltip(marker, viewOptions()));
  tooltip.hidden = false;
  placeTooltip(tooltip, event);
});

// WCAG 1.4.13: the tooltip stays while the pointer moves onto it, and Escape hides it.
byId('cf-map').addEventListener('pointerout', (event) => {
  if (!markerAt(event.target)) return;
  clearTimeout(tooltipTimer);
  tooltipTimer = setTimeout(hideTooltip, 300);
});
byId('map-tooltip').addEventListener('pointerenter', () => clearTimeout(tooltipTimer));
byId('map-tooltip').addEventListener('pointerleave', hideTooltip);

function clearFilters() {
  state.filter = 'all';
  state.query = '';
  search.value = '';
  syncFilterControls();
  syncUrl();
  renderComponents();
  // The "Show all components" button is gone now; keep the visitor near the search.
  search.focus();
}

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  themeButton.setAttribute('aria-pressed', String(theme === 'dark'));
}

function switchTheme() {
  theme = toggleTheme(theme);
  themeChosen = true;
  writePref('netwatch.theme', theme);
  applyTheme();
}

darkScheme.addEventListener('change', (event) => {
  if (themeChosen) return;
  theme = event.matches ? 'dark' : 'light';
  applyTheme();
});

function toggleLanguage() {
  lang = lang === 'en' ? 'es' : 'en';
  t = createTranslator(lang);
  writePref('netwatch.lang', lang);
  applyStaticText();
  renderAll();
}

/** The header button shows the shortcut the way this platform writes it. */
function applyShortcutHint() {
  const button = /** @type {HTMLElement} */ (
    document.querySelector('[data-action="open-palette"]')
  );
  button.setAttribute('aria-keyshortcuts', IS_MAC ? 'Meta+K' : 'Control+K');
  const hint = /** @type {HTMLElement} */ (button.querySelector('[data-shortcut-hint]'));
  hint.textContent = IS_MAC ? '⌘K' : 'Ctrl K';
}

/** Draws the matches, the highlighted option and the "No matches" status. */
function renderPaletteResults() {
  const { results, active } = paletteState;
  replaceHtml(byId('palette-results'), renderPaletteOptions(results, active, { locale: lang }));
  paletteInput.setAttribute('aria-expanded', String(results.length > 0));
  if (results.length > 0) {
    paletteInput.setAttribute('aria-activedescendant', `palette-option-${active}`);
    byId(`palette-option-${active}`).scrollIntoView({ block: 'nearest' });
  } else {
    paletteInput.removeAttribute('aria-activedescendant');
  }
  const key = paletteStatusKey({
    query: paletteInput.value,
    matches: results.length,
    components: state.summary ? 'ready' : state.cloudflareFailed ? 'failed' : 'loading',
  });
  byId('palette-status').textContent = key === null ? '' : t(key);
}

function searchFromInput() {
  paletteState.results = searchPalette(paletteState.items, paletteInput.value);
  paletteState.active = 0;
  renderPaletteResults();
}

/** Everything the palette can jump to, from the data loaded so far. */
function paletteItems() {
  // Categories are searched in the visitor's language, like they are shown.
  const translated = (/** @type {readonly Service[]} */ services) =>
    services.map((s) => ({ ...s, category: categoryLabel(t, s.category) }));
  return buildPaletteItems({
    games: translated(GAMES),
    web: translated(WEB_SERVICES),
    components: state.summary?.components ?? [],
  });
}

/** Picks up data that arrived while the palette is open, keeping the highlighted item. */
function rebuildPalette() {
  const highlighted = paletteState.results[paletteState.active]?.id;
  paletteState.items = paletteItems();
  paletteState.results = searchPalette(paletteState.items, paletteInput.value);
  paletteState.active = Math.max(
    0,
    paletteState.results.findIndex((item) => item.id === highlighted),
  );
  renderPaletteResults();
}

function openPalette() {
  if (palette.open) {
    paletteInput.select();
    return;
  }
  paletteState.items = paletteItems();
  paletteInput.value = '';
  searchFromInput();
  palette.showModal();
  paletteInput.focus();
}

/**
 * Highlights a target for a moment. CSS animates it only when motion is allowed.
 * @param {Element | null} element
 */
function flash(element) {
  if (!element) return;
  element.setAttribute('data-target-flash', '');
  setTimeout(() => element.removeAttribute('data-target-flash'), 2000);
}

/**
 * Jumps to a palette item: its tab, its card or group opened, scrolled into view and focused.
 * @param {PaletteItem} item
 */
function choosePaletteItem(item) {
  palette.close();
  const { target } = item;
  const disclosure = target.kind === 'component' ? `group:${target.group}` : `service:${target.id}`;
  if (target.kind === 'component') {
    // A filter or search could hide the component; show everything.
    state.filter = 'all';
    state.query = '';
    search.value = '';
    syncFilterControls();
    syncUrl();
  }
  state.toggles.set(disclosure, true);
  selectTab(item.tab);
  renderAll();
  const service = target.kind === 'service' ? SERVICES_BY_ID.get(target.id) : undefined;
  if (service?.kind === 'statuspage' && !state.incidents.has(service.id)) loadIncidents(service);

  const group = document.querySelector(`[data-disclosure="${CSS.escape(disclosure)}"]`);
  const element =
    target.kind === 'component'
      ? document.querySelector(`[data-component="${CSS.escape(target.id)}"]`)
      : group;
  element?.scrollIntoView({ block: 'center' });
  /** @type {HTMLElement | null} */ (group?.querySelector('summary') ?? null)?.focus({
    preventScroll: true,
  });
  flash(element);
}

/**
 * Whether a click landed outside the dialog's box, on its backdrop.
 * @param {MouseEvent} event
 */
function onBackdrop(event) {
  const box = palette.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const target = event.target;

  if (target === palette) {
    if (onBackdrop(event)) palette.close();
    return;
  }
  const marker = markerForClick(event);
  if (marker) {
    showLocation(marker);
    return;
  }
  const option = /** @type {HTMLElement | null} */ (target.closest('[data-palette-index]'));
  if (option) {
    const item = paletteState.results[Number(option.dataset.paletteIndex)];
    if (item) choosePaletteItem(item);
    return;
  }
  if (target.closest('[data-action="open-palette"]')) {
    openPalette();
    return;
  }
  if (target.closest('[data-action="toggle-single-keys"]')) {
    toggleSingleKeys();
    return;
  }

  // Record what the visitor opens or closes, before the browser toggles it.
  const summary = target.closest('summary');
  const details = /** @type {HTMLDetailsElement | null} */ (summary?.parentElement ?? null);
  if (summary && details?.dataset.disclosure !== undefined) {
    recordToggle(details, !details.open);
    return;
  }

  if (target.closest('[data-action="refresh"]')) {
    refresh().then(announceUpdated);
    return;
  }
  const retry = /** @type {HTMLElement | null} */ (
    target.closest('[data-action="retry-incidents"]')?.closest('[data-incidents-for]') ?? null
  );
  if (retry) {
    const service = SERVICES_BY_ID.get(String(retry.dataset.incidentsFor));
    if (service) loadIncidents(service);
    return;
  }
  if (target.closest('[data-action="clear-filters"]')) {
    clearFilters();
    return;
  }
  if (target.closest('[data-action="toggle-language"]')) {
    toggleLanguage();
    return;
  }
  if (target.closest('[data-action="toggle-theme"]')) {
    switchTheme();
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

// Find in page and text fragments open a closed <details> without a click. `toggle` does
// not bubble, so listen in the capture phase. Events whose state matches
// `data-known-open` came from a re-render (parsing `<details open>`) or a recorded click.
document.addEventListener(
  'toggle',
  (event) => {
    const details = /** @type {HTMLDetailsElement} */ (event.target);
    if (!(details instanceof HTMLElement) || details.dataset.disclosure === undefined) return;
    if (details.getAttribute('data-known-open') === String(details.open)) return;
    recordToggle(details, details.open);
  },
  true,
);

search.addEventListener('input', () => {
  state.query = search.value;
  syncUrl();
  renderComponents();
});

paletteInput.addEventListener('input', searchFromInput);

/**
 * Arrow keys move the highlight, wrapping around; Enter jumps to it.
 * @param {KeyboardEvent} event
 * @returns {boolean} whether the key was handled
 */
function paletteKey(event) {
  const { results } = paletteState;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (results.length === 0) return true;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    paletteState.active = (paletteState.active + step + results.length) % results.length;
    renderPaletteResults();
    return true;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    const item = results[paletteState.active];
    if (item) choosePaletteItem(item);
    return true;
  }
  return false;
}

/**
 * Arrow keys, Home and End on the tab list. With Alt, Ctrl or Cmd held the keys belong to
 * the browser (Alt+Left is Back), so they are left alone.
 * @param {KeyboardEvent} event
 * @param {HTMLElement} tab
 */
function tabKey(event, tab) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const next = nextTabIndex(
    TABS.indexOf(/** @type {string} */ (tab.dataset.tab)),
    event.key,
    TABS.length,
  );
  if (next === null) return;
  event.preventDefault();
  selectTab(TABS[next]);
  byId(`tab-${TABS[next]}`).focus();
}

document.addEventListener('keydown', (event) => {
  // Keys that compose IME text are not commands. Safari sends the Enter that confirms a
  // composition after compositionend, with keyCode 229.
  if (!(event.target instanceof Element) || event.isComposing || event.keyCode === 229) return;
  const target = event.target;
  if (target === paletteInput && paletteKey(event)) return;
  const tab = /** @type {HTMLElement | null} */ (target.closest('[data-tab]'));
  if (tab) tabKey(event, tab);
  if (event.defaultPrevented) return;

  const action = shortcutFor({
    key: event.key,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
    targetIsEditable: target.closest('input, textarea, select, [contenteditable="true"]') !== null,
    singleKeys,
  });
  if (action === null) return;
  if (action === 'close') {
    // Only the palette and the map tooltip close here; otherwise Escape keeps its usual
    // meaning, such as clearing the search box.
    if (palette.open) {
      event.preventDefault();
      palette.close();
    } else if (!byId('map-tooltip').hidden) {
      event.preventDefault();
      hideTooltip();
    }
    return;
  }
  event.preventDefault();
  if (action === 'open-palette') {
    openPalette();
  } else if (action === 'focus-search') {
    selectTab('cloudflare');
    search.focus();
  } else {
    const name = TABS[Number(action.slice('tab-'.length)) - 1];
    selectTab(name);
    // The focused element may sit in a panel that is now hidden.
    byId(`tab-${name}`).focus();
  }
});

window.addEventListener('hashchange', () => selectTab(tabFromHash(location.hash)));

applyTheme();
applyStaticText();
applyShortcutHint();
syncFilterControls();
search.value = state.query;
renderAll();
selectTab(tabFromHash(location.hash));
refresh();

/** Whether a timed refresh was skipped because the tab was hidden. */
let missedTick = false;

/** A timed refresh: skipped while the tab is hidden, and silent like every timed refresh. */
function tickRefresh() {
  if (document.visibilityState === 'hidden') {
    missedTick = true;
    return;
  }
  refresh();
}

let refreshTimer = setInterval(tickRefresh, REFRESH_INTERVAL_MS);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (!missedTick && !isStale(state.updatedAt, Date.now(), REFRESH_INTERVAL_MS)) return;
  missedTick = false;
  // Restart the interval so the next timed refresh is a full interval away,
  // never seconds after the refresh triggered by coming back to the tab.
  clearInterval(refreshTimer);
  refreshTimer = setInterval(tickRefresh, REFRESH_INTERVAL_MS);
  refresh();
});
