import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPaletteItems,
  paletteStatusKey,
  searchPalette,
  renderPaletteOptions,
} from '../src/ui/palette.js';

const games = [{ id: 'steam', name: 'Steam', category: 'Gaming' }];
const web = [
  { id: 'github', name: 'GitHub', category: 'Cloud' },
  { id: 'gmail', name: 'Gmail', category: 'Google' },
];
const components = [
  { id: 'c1', name: 'São Paulo, Brazil - (GRU)', groupName: 'South America' },
  { id: 'c2', name: 'Paris, France - (CDG)', groupName: 'Europe' },
];
const items = buildPaletteItems({ games, web, components });
const labels = (list) => list.map((i) => i.label);

test('buildPaletteItems covers games, web services and components with their tabs', () => {
  assert.deepEqual(
    items.map((i) => [i.label, i.tab, i.hint]),
    [
      ['Steam', 'games', 'Gaming'],
      ['GitHub', 'web', 'Cloud'],
      ['Gmail', 'web', 'Google'],
      ['São Paulo, Brazil - (GRU)', 'cloudflare', 'South America'],
      ['Paris, France - (CDG)', 'cloudflare', 'Europe'],
    ],
  );
  assert.deepEqual(items[3].target, { kind: 'component', id: 'c1', group: 'South America' });
});
test('searchPalette ranks prefix, word-start, substring, then hint matches', () => {
  assert.deepEqual(labels(searchPalette(items, 'g')), [
    'GitHub',
    'Gmail',
    'São Paulo, Brazil - (GRU)',
    'Paris, France - (CDG)',
    'Steam',
  ]);
});
test('searchPalette ignores case and accents', () => {
  assert.deepEqual(labels(searchPalette(items, 'SAO PAULO')), ['São Paulo, Brazil - (GRU)']);
});
test('searchPalette matches hints last and respects the limit', () => {
  assert.deepEqual(labels(searchPalette(items, 'europe')), ['Paris, France - (CDG)']);
  assert.equal(searchPalette(items, 'a', 2).length, 2);
});
test('searchPalette returns nothing for a blank query', () =>
  assert.deepEqual(searchPalette(items, '   '), []));
test('renderPaletteOptions escapes labels and marks the active option', () => {
  const out = String(renderPaletteOptions([{ ...items[1], label: '<b>Git</b>' }, items[2]], 1));
  assert.match(out, /&lt;b&gt;Git&lt;\/b&gt;/);
  assert.match(out, /id="palette-option-0"[^>]*aria-selected="false"/);
  assert.match(out, /id="palette-option-1"[^>]*aria-selected="true"/);
  assert.equal(String(renderPaletteOptions([], 0)), '');
});
test('renderPaletteOptions marks component names as English on a non-English page', () => {
  const es = String(renderPaletteOptions([items[0], items[3]], 0, { locale: 'es' }));
  assert.match(es, /id="palette-option-1"[^>]*><span class="palette-label" lang="en">/);
  assert.doesNotMatch(es, /id="palette-option-0"[^>]*><span class="palette-label" lang/);
  assert.doesNotMatch(String(renderPaletteOptions([items[3]], 0)), /lang=/);
});
test('paletteStatusKey explains an empty or partial search', () => {
  const key = (query, matches, components) => paletteStatusKey({ query, matches, components });
  assert.equal(key('', 0, 'ready'), null);
  assert.equal(key('   ', 0, 'loading'), null);
  assert.equal(key('tok', 2, 'ready'), null);
  assert.equal(key('tok', 0, 'ready'), 'palette.noMatches');
  assert.equal(key('lima', 0, 'loading'), 'palette.cloudflareLoading');
  assert.equal(key('lima', 0, 'failed'), 'palette.cloudflareFailed');
  assert.equal(key('tik', 1, 'loading'), 'palette.cloudflareLoading');
});
