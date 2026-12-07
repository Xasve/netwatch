import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePopCode, project, buildMarkers, nearestMarker } from '../src/core/map.js';
import { renderMap, renderMarkerTooltip } from '../src/ui/map-view.js';
import { createTranslator } from '../src/i18n/translate.js';
import { WORLD_PATH } from '../src/data/world-path.js';
import { POP_COORDS } from '../src/data/pop-coords.js';

const c = (id, name, level) => ({ id, name, groupName: 'X', level, updatedAt: null });
const coords = { NRT: [35.76, 140.39], CDG: [49.01, 2.55], GRU: [-23.43, -46.47] };
const t = createTranslator('en');

test('parsePopCode reads the IATA code at the end of a component name', () => {
  assert.equal(parsePopCode('Tokyo, Japan - (NRT)'), 'NRT');
  assert.equal(parsePopCode('API'), null);
  assert.equal(parsePopCode('Lima - (lim)'), null);
});
test('parsePopCode ignores product names that end in an acronym', () => {
  assert.equal(parsePopCode('Data Loss Prevention (DLP)'), null);
  assert.equal(parsePopCode('Cloud Network Interconnect (CNI)'), null);
});
test('project maps the corners and centre of a 360x180 plane', () => {
  assert.deepEqual(
    [project(0, 0), project(90, -180), project(-90, 180)],
    [
      { x: 180, y: 90 },
      { x: 0, y: 0 },
      { x: 360, y: 180 },
    ],
  );
});
test('buildMarkers places known codes, counts the rest and draws problems last', () => {
  const { markers, unplaced } = buildMarkers(
    [
      c('1', 'Tokyo - (NRT)', 'outage'),
      c('2', 'Paris - (CDG)', 'operational'),
      c('3', 'Nowhere - (ZZZ)', 'degraded'),
      c('4', 'API', 'operational'),
      c('5', 'São Paulo - (GRU)', 'degraded'),
    ],
    coords,
  );
  assert.deepEqual(
    markers.map((m) => [m.id, m.code]),
    [
      ['2', 'CDG'],
      ['5', 'GRU'],
      ['1', 'NRT'],
    ],
  );
  assert.equal(unplaced, 2);
  assert.deepEqual([markers[0].x, markers[0].y], [182.55, 40.99]);
});
test('renderMap labels the figure, marks levels and dims markers outside the highlight', () => {
  const model = buildMarkers(
    [c('1', 'Tokyo - (NRT)', 'outage'), c('2', 'Paris - (CDG)', 'operational')],
    coords,
  );
  const out = String(renderMap(model, { t, highlight: new Set(['1']) }));
  assert.match(out, /role="img"/);
  assert.match(out, /<title>[^<]*2[^<]*<\/title>/);
  assert.match(out, /data-marker="1"[^>]*data-level="outage"/);
  assert.match(out, /data-marker="2"[^>]*data-dim="true"/);
  assert.doesNotMatch(out, /data-marker="1"[^>]*data-dim/);
});
test('renderMap says how many locations it could not place', () => {
  assert.match(
    String(renderMap({ markers: [], unplaced: 3 }, { t })),
    /<p class="map-unplaced">3 locations not shown on the map<\/p>/,
  );
  assert.doesNotMatch(String(renderMap({ markers: [], unplaced: 0 }, { t })), /not shown/i);
});
test('renderMap uses singular forms for one location', () => {
  const one = buildMarkers([c('1', 'Tokyo - (NRT)', 'outage')], coords);
  const out = String(renderMap({ ...one, unplaced: 1 }, { t }));
  assert.match(out, /<title>Map of 1 Cloudflare data center<\/title>/);
  assert.match(out, />1 location not shown on the map</);
  const es = String(renderMap({ ...one, unplaced: 1 }, { t: createTranslator('es') }));
  assert.match(es, /<title>Mapa de 1 centro de datos de Cloudflare<\/title>/);
  assert.match(es, />1 ubicación no se muestra en el mapa</);
});
test('generated map data looks sane', () => {
  assert.ok(WORLD_PATH.startsWith('M'));
  assert.ok(Object.keys(POP_COORDS).length >= 200);
  for (const [code, [lat, lon]] of Object.entries(POP_COORDS)) {
    assert.match(code, /^[A-Z]{3}$/);
    assert.ok(Math.abs(lat) <= 90 && Math.abs(lon) <= 180, code);
  }
});
test('the marker tooltip names the place and its level, marking the name English', () => {
  const [marker] = buildMarkers([c('1', 'Tokyo, Japan - (NRT)', 'outage')], coords).markers;
  const es = String(renderMarkerTooltip(marker, { t: createTranslator('es'), locale: 'es' }));
  assert.match(es, /<span class="map-tooltip-name" lang="en">Tokyo, Japan - \(NRT\)<\/span>/);
  assert.match(es, /data-level="outage">Caída</);
  assert.doesNotMatch(String(renderMarkerTooltip(marker, { t })), /lang=/);
});
test('markers differ in shape as well as colour, and the legend lists each level', () => {
  const places = { AAA: [10, 10], BBB: [20, 20], CCC: [30, 30], DDD: [40, 40] };
  const model = buildMarkers(
    [
      c('ok', 'A - (AAA)', 'operational'),
      c('slow', 'B - (BBB)', 'degraded'),
      c('down', 'C - (CCC)', 'outage'),
      c('work', 'D - (DDD)', 'maintenance'),
    ],
    places,
  );
  const out = String(renderMap(model, { t }));
  const shapes = (id) => {
    const group = new RegExp(`<g data-marker="${id}"[^>]*>(.*?)</g>`, 's').exec(out)[1];
    return [...group.matchAll(/class="(marker-\w+)"[^>]*r="([\d.]+)"/g)].map(
      (m) => `${m[1]} ${m[2]}`,
    );
  };
  assert.deepEqual(shapes('ok'), ['marker-dot 1.3']);
  assert.deepEqual(shapes('slow'), ['marker-dot 2.4']);
  assert.deepEqual(shapes('down'), ['marker-dot 2.2', 'marker-ring 3.8']);
  assert.deepEqual(shapes('work'), ['marker-ring 2.2']);
  for (const level of ['operational', 'degraded', 'outage', 'maintenance']) {
    assert.match(out, new RegExp(`<li data-level="${level}">`));
  }
});

test('nearestMarker picks the closest marker within the radius', () => {
  const at = (/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ y) => ({
    id,
    name: id,
    code: id,
    level: /** @type {const} */ ('operational'),
    x,
    y,
  });
  const markers = [at('a', 10, 10), at('b', 14, 10), at('c', 14, 10)];
  assert.equal(nearestMarker(markers, { x: 11, y: 10 }, 3)?.id, 'a');
  assert.equal(
    nearestMarker(markers, { x: 13, y: 10 }, 3)?.id,
    'c',
    'a tie goes to the one on top',
  );
  assert.equal(nearestMarker(markers, { x: 30, y: 30 }, 3), null);
  assert.equal(nearestMarker([], { x: 0, y: 0 }, 3), null);
});
