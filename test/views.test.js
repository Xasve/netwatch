import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSummary } from '../src/core/statuspage.js';
import { renderRegionState, renderTally } from '../src/ui/common.js';
import { renderOverview, renderComponentGroups } from '../src/ui/cloudflare-view.js';
import { renderServiceCard, renderServiceGrid } from '../src/ui/services-view.js';
import { createTranslator } from '../src/i18n/translate.js';

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/summary.json', import.meta.url), 'utf8'),
);
const opts = { statusPageUrl: 'https://cf.test', locale: 'en-US', timeZone: 'UTC' };
const svc = {
  id: 'nf',
  name: 'Netflix',
  category: 'Entertainment',
  kind: 'probe',
  probeUrl: 'https://nf.test',
  link: 'https://nf.test/help',
};
const unknown = { level: 'unknown', label: 'Unknown', detail: '' };
const s = (x) => String(x);

test('service card escapes API-provided text', () => {
  const out = s(
    renderServiceCard(svc, {
      level: 'degraded',
      label: 'Degraded',
      detail: '<img src=x onerror=alert(1)>',
    }),
  );
  assert.ok(out.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!out.includes('<img'));
});
test('service card exposes its level, links out safely and labels the link honestly', () => {
  const out = s(renderServiceCard(svc, { level: 'reachable', label: 'Reachable', detail: 'x' }));
  assert.match(out, /data-level="reachable"/);
  assert.match(out, /data-service="nf"/);
  assert.match(out, /rel="noopener noreferrer"/);
  assert.match(out, />Official status page</);
  assert.ok(!out.includes('Operational'));
  assert.match(
    s(renderServiceCard({ ...svc, linkLabel: 'Official site' }, unknown)),
    />Official site</,
  );
});
test('service grid groups by category and has an empty state', () => {
  const out = s(
    renderServiceGrid([svc, { ...svc, id: 'sp', category: 'Music' }], [unknown, unknown]),
  );
  assert.ok(out.indexOf('Entertainment') < out.indexOf('Music'));
  assert.match(s(renderServiceGrid([], [])), /data-state="empty"/);
});
test('overview escapes incident names, shows formatted dates and links to the official page', () => {
  const out = s(renderOverview(parseSummary(fixture), opts));
  assert.ok(out.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!out.includes('<script>'));
  assert.match(
    out,
    /<time[^>]*datetime="2026-12-06T15:30:00Z"[^>]*>Dec 6, 2026, 3:30\sPM<\/time>/u,
  );
  assert.match(out, /href="https:\/\/cf\.test"/);
  assert.match(out, /Monitoring 6 components/);
});
test('overview counts incidents and maintenance and says how many are hidden', () => {
  const out = s(renderOverview(parseSummary(fixture), opts));
  assert.match(out, /Active incidents \(2\)/);
  assert.match(out, /Scheduled maintenance \(6\)/);
  assert.ok(out.includes('M5') && !out.includes('M6'));
  assert.match(out, /1 more on the official status page/);
});
test('overview never prints Invalid Date', () => {
  const summary = parseSummary(fixture);
  summary.incidents[0].updatedAt = 'garbage';
  assert.ok(!s(renderOverview(summary, opts)).includes('Invalid Date'));
});
test('overview reports when there are no incidents or maintenance, with the overall badge', () => {
  const out = s(
    renderOverview(
      parseSummary({ status: { indicator: 'none', description: 'All Systems Operational' } }),
      opts,
    ),
  );
  assert.match(out, /No active incidents\./);
  assert.match(out, /No scheduled maintenance\./);
  assert.match(out, /data-level="operational"[^>]*>Operational</);
});
test('component groups render levels and valid update times only', () => {
  const out = s(
    renderComponentGroups(
      [
        {
          name: 'Asia',
          items: [
            {
              id: '1',
              name: 'Tokyo',
              groupName: 'Asia',
              level: 'outage',
              updatedAt: '2026-12-06T15:30:00Z',
            },
            {
              id: '2',
              name: 'Singapore',
              groupName: 'Asia',
              level: 'degraded',
              updatedAt: 'garbage',
            },
          ],
        },
      ],
      opts,
    ),
  );
  assert.match(out, /<h3[^>]*>Asia<\/h3>/);
  assert.match(out, /data-level="outage"/);
  assert.match(out, /Dec 6, 2026, 3:30\sPM/u);
  assert.ok(!out.includes('Invalid Date'));
});
test('empty component list offers to clear the filters', () => {
  const out = s(renderComponentGroups([]));
  assert.match(out, /data-state="empty"/);
  assert.match(out, /data-action="clear-filters"/);
});
test('tally lists counts in a fixed order with Not verified last', () => {
  const out = s(
    renderTally({ operational: 3, degraded: 2, outage: 1, maintenance: 0, unverified: 4 }),
  );
  const order = ['Operational', 'Degraded', 'Outage', 'Maintenance', 'Not verified'].map((l) =>
    out.indexOf(l),
  );
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    order,
  );
  assert.match(out, /data-level="unknown"[^>]*>4</);
});
test('region state uses role=alert only for errors and can carry an action', () => {
  assert.match(
    s(renderRegionState('error', 'x', { action: { name: 'refresh', label: 'Try again now' } })),
    /role="alert"[\s\S]*data-action="refresh"/,
  );
  assert.match(s(renderRegionState('loading', 'x')), /role="status"/);
});
test('rendered copy has no em or en dashes', () => {
  const outs = [
    renderOverview(parseSummary(fixture), opts),
    renderOverview(parseSummary(null), opts),
    renderComponentGroups([]),
    renderServiceGrid([svc], [unknown]),
    renderServiceGrid([], []),
    renderTally({ operational: 0, degraded: 0, outage: 0, maintenance: 0, unverified: 0 }),
  ].map(s);
  for (const out of outs) assert.ok(!/[–—]/.test(out), out);
});
test('renderers speak Spanish when given a Spanish translator', () => {
  const t = createTranslator('es');
  assert.match(
    s(renderOverview(parseSummary(fixture), { ...opts, t, locale: 'es' })),
    /Incidentes activos \(2\)/,
  );
  assert.match(
    s(
      renderServiceCard(
        svc,
        { level: 'reachable', label: 'Reachable', detail: 'x', detailKey: 'detail.probeReachable' },
        { t },
      ),
    ),
    /Sin API de estado pública\. El sitio responde\./,
  );
  assert.match(
    s(
      renderTally({ operational: 1, degraded: 0, outage: 0, maintenance: 0, unverified: 0 }, { t }),
    ),
    /Operativo/,
  );
});
test('category headings are translated, and an unknown category shows its own name', () => {
  const t = createTranslator('es');
  const out = s(
    renderServiceGrid([svc, { ...svc, id: 'sp', category: 'Music' }], [unknown, unknown], { t }),
  );
  assert.match(out, /<h3[^>]*>Entretenimiento<\/h3>/);
  assert.match(out, /<h3[^>]*>Music<\/h3>/);
});
