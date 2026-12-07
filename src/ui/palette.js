import { html } from '../lib/html.js';
import { providerLang } from './common.js';

/** @typedef {import('../lib/html.js').SafeHtml} SafeHtml */
/**
 * @typedef {object} PaletteItem
 * @property {string} id
 * @property {string} label
 * @property {string} hint
 * @property {'cloudflare' | 'games' | 'web'} tab
 * @property {{kind: 'service', id: string} | {kind: 'component', id: string, group: string}} target
 */

/**
 * Everything the palette can jump to: games, web services, then Cloudflare components.
 * Services are hinted with their category, components with their group.
 * @param {{games: Array<{id: string, name: string, category: string}>, web: Array<{id: string, name: string, category: string}>, components: Array<{id: string, name: string, groupName: string}>}} sources
 * @returns {PaletteItem[]}
 */
export function buildPaletteItems({ games, web, components }) {
  /** @param {'games' | 'web'} tab */
  const service = (tab) => (/** @type {{id: string, name: string, category: string}} */ s) => ({
    id: `service:${s.id}`,
    label: s.name,
    hint: s.category,
    tab,
    target: /** @type {const} */ ({ kind: 'service', id: s.id }),
  });
  return [
    ...games.map(service('games')),
    ...web.map(service('web')),
    ...components.map((c) => ({
      id: `component:${c.id}`,
      label: c.name,
      hint: c.groupName,
      tab: /** @type {const} */ ('cloudflare'),
      target: /** @type {const} */ ({ kind: 'component', id: c.id, group: c.groupName }),
    })),
  ];
}

/** Lower case without accents, so "SAO" finds "São". */
const normalize = (/** @type {string} */ text) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * How well an item matches: 0 label starts with the query, 1 a word in the label does,
 * 2 the label contains it, 3 only the hint contains it, -1 no match.
 * @param {PaletteItem} item
 * @param {string} query normalized
 */
function rank(item, query) {
  const label = normalize(item.label);
  if (label.startsWith(query)) return 0;
  if (label.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(query))) return 1;
  if (label.includes(query)) return 2;
  return normalize(item.hint).includes(query) ? 3 : -1;
}

/**
 * Finds items for a query, ignoring case and accents, best matches first; ties keep the
 * input order. A blank query finds nothing.
 * @param {PaletteItem[]} items
 * @param {string} query
 * @param {number} [limit]
 * @returns {PaletteItem[]}
 */
export function searchPalette(items, query, limit = 8) {
  const needle = normalize(query.trim());
  if (needle === '') return [];
  return items
    .map((item, index) => ({ item, index, rank: rank(item, needle) }))
    .filter((match) => match.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, limit)
    .map((match) => match.item);
}

/**
 * The palette's listbox options. `active` is the highlighted index. Component names and
 * groups come from Cloudflare in English, so they are marked as such on a non-English page.
 * @param {PaletteItem[]} results
 * @param {number} active
 * @param {{locale?: string}} [opts]
 * @returns {SafeHtml}
 */
export function renderPaletteOptions(results, active, { locale } = {}) {
  const en = providerLang(locale);
  return html`${results.map((item, i) => {
    const lang = item.target.kind === 'component' ? en : null;
    return html`<li role="option" id="palette-option-${i}" class="palette-option" data-palette-index="${i}" aria-selected="${String(i === active)}"><span class="palette-label"${lang}>${item.label}</span> <span class="palette-hint"${lang}>${item.hint}</span></li>`;
  })}`;
}

/**
 * The message key for the palette's status line, or `null` when nothing needs saying.
 * While Cloudflare components are loading or failed, that is said instead of "No
 * matches", since a data center may be missing only for that reason.
 * @param {{query: string, matches: number, components: 'ready' | 'loading' | 'failed'}} search
 * @returns {string | null}
 */
export function paletteStatusKey({ query, matches, components }) {
  if (query.trim() === '') return null;
  if (components === 'loading') return 'palette.cloudflareLoading';
  if (components === 'failed') return 'palette.cloudflareFailed';
  return matches === 0 ? 'palette.noMatches' : null;
}
