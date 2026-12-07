import { SEVERITY } from './status.js';

/** @typedef {import('./types.js').Component} Component */
/** @typedef {import('./types.js').Level} Level */
/**
 * @typedef {object} Marker
 * @property {string} id the component's id
 * @property {string} name
 * @property {string} code IATA code
 * @property {Level} level
 * @property {number} x
 * @property {number} y
 */

/**
 * Cloudflare names data centers `City, Country - (IATA)`. The ` - ` matters: products
 * such as "Data Loss Prevention (DLP)" also end in three capitals in brackets.
 */
const POP_CODE = / - \(([A-Z]{3})\)\s*$/;

/**
 * The IATA code at the end of a component name, or `null` when there is none.
 * @param {string} name
 * @returns {string | null}
 */
export function parsePopCode(name) {
  return POP_CODE.exec(name)?.[1] ?? null;
}

const round2 = (/** @type {number} */ n) => Math.round(n * 100) / 100;

/**
 * Equirectangular projection onto a 360 by 180 plane, with the origin at the top left.
 * @param {number} lat
 * @param {number} lon
 * @returns {{x: number, y: number}}
 */
export function project(lat, lon) {
  return { x: round2(lon + 180), y: round2(90 - lat) };
}

/**
 * Map markers for components whose code has known coordinates. Problems come last so
 * they are drawn on top; inside a level the input order is kept.
 * @param {Component[]} components
 * @param {Record<string, [number, number]>} coords latitude and longitude by IATA code
 * @returns {{markers: Marker[], unplaced: number}} `unplaced` counts the components left out
 */
export function buildMarkers(components, coords) {
  /** @type {Marker[]} */
  const markers = [];
  let unplaced = 0;
  for (const { id, name, level } of components) {
    const code = parsePopCode(name);
    if (code === null || !Object.hasOwn(coords, code)) {
      unplaced += 1;
      continue;
    }
    const [lat, lon] = coords[code];
    markers.push({ id, name, code, level, ...project(lat, lon) });
  }
  markers.sort((a, b) => SEVERITY[a.level] - SEVERITY[b.level]);
  return { markers, unplaced };
}

/**
 * The marker nearest to a point, if it is within `radius`; otherwise `null`. On a tie the
 * later marker wins, since it is drawn on top. Lets a tap near a tiny dot still pick it.
 * @param {Marker[]} markers
 * @param {{x: number, y: number}} point in map coordinates
 * @param {number} radius in map coordinates
 * @returns {Marker | null}
 */
export function nearestMarker(markers, { x, y }, radius) {
  let nearest = null;
  let best = radius;
  for (const marker of markers) {
    const distance = Math.hypot(marker.x - x, marker.y - y);
    if (distance <= best) {
      nearest = marker;
      best = distance;
    }
  }
  return nearest;
}
