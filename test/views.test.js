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
  const site = { ...svc, linkLabel: 'link.officialSite' };
  assert.match(s(renderServiceCard(site, unknown)), />Official site</);
  assert.match(
    s(renderServiceCard(site, unknown, { t: createTranslator('es') })),
    />Sitio oficial</,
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
const tagOf = (out, id) =>
  out.match(new RegExp(`<details[^>]*data-disclosure="${id}"[^>]*>`))?.[0] ?? '';
const isOpenTag = (tag) => /\sopen(?=[\s>=])/.test(tag);
test('groups render closed by default, open under a search or filter, and toggles win', () => {
  const asia = {
    name: 'Asia',
    items: [{ id: '1', name: 'Tokyo', groupName: 'Asia', level: 'outage', updatedAt: null }],
  };
  const eu = {
    name: 'Europe',
    items: [{ id: '2', name: 'Paris', groupName: 'Europe', level: 'operational', updatedAt: null }],
  };
  const out = s(renderComponentGroups([asia, eu], { toggles: new Map(), query: '' }));
  assert.ok(tagOf(out, 'group:Europe'));
  assert.deepEqual(
    [isOpenTag(tagOf(out, 'group:Asia')), isOpenTag(tagOf(out, 'group:Europe'))],
    [false, false],
  );
  const searched = s(renderComponentGroups([asia], { query: 'tok' }));
  assert.equal(isOpenTag(tagOf(searched, 'group:Asia')), true);
  const filtered = s(renderComponentGroups([asia], { filter: 'outage' }));
  assert.equal(isOpenTag(tagOf(filtered, 'group:Asia')), true);
  const closedByVisitor = s(
    renderComponentGroups([asia], { query: 'tok', toggles: new Map([['group:Asia', false]]) }),
  );
  assert.equal(isOpenTag(tagOf(closedByVisitor, 'group:Asia')), false);
  const forced = s(
    renderComponentGroups([eu], { toggles: new Map([['group:Europe', true]]), query: '' }),
  );
  assert.equal(isOpenTag(tagOf(forced, 'group:Europe')), true);
});
test('service cards are closed by default and only Statuspage cards have an incidents region', () => {
  const sp = { ...svc, id: 'gh', kind: 'statuspage', api: 'https://gh.test/api/v2/status.json' };
  const closed = s(renderServiceCard(svc, unknown, { toggles: new Map() }));
  assert.ok(tagOf(closed, 'service:nf'));
  assert.equal(isOpenTag(tagOf(closed, 'service:nf')), false);
  assert.doesNotMatch(s(renderServiceCard(svc, unknown, {})), /data-incidents-for/);
  const open = s(renderServiceCard(sp, unknown, { toggles: new Map([['service:gh', true]]) }));
  assert.equal(isOpenTag(tagOf(open, 'service:gh')), true);
  assert.match(open, /data-incidents-for="gh"/);
});
test('an open Statuspage card shows its incidents as loading, failed with a retry, or listed', () => {
  const sp = { ...svc, id: 'gh', kind: 'statuspage', api: 'https://gh.test/api/v2/status.json' };
  const card = (entry) =>
    s(
      renderServiceCard(sp, unknown, {
        toggles: new Map([['service:gh', true]]),
        incidents: new Map([['gh', entry]]),
      }),
    );
  assert.match(card('loading'), /data-incidents-for="gh"><div[^>]*data-state="loading"/);
  assert.match(card('error'), /data-state="error"[\s\S]*data-action="retry-incidents"/);
  assert.match(
    card([{ name: '<b>Down</b>', status: 'investigating', body: '', updatedAt: null }]),
    /&lt;b&gt;Down&lt;\/b&gt;/,
  );
  assert.match(card([]), /No active incidents\./);
});
test('provider text is marked as English when the page is not', () => {
  const t = createTranslator('es');
  const summary = parseSummary(fixture);
  const overview = s(renderOverview(summary, { ...opts, t, locale: 'es' }));
  assert.match(overview, /<p class="incident-name" lang="en">/);
  assert.match(overview, /<p class="overview-description" lang="en">/);
  const groups = s(
    renderComponentGroups([{ name: 'Asia', items: summary.components.slice(0, 1) }], {
      t,
      locale: 'es',
    }),
  );
  assert.match(groups, /<span class="component-name" lang="en">/);
  const card = (detailKey) =>
    s(
      renderServiceCard(
        svc,
        { level: 'degraded', label: '', detail: 'Minor outage', detailKey },
        {
          t,
          locale: 'es',
        },
      ),
    );
  assert.match(card(undefined), /<p class="service-detail" lang="en">Minor outage/);
  assert.doesNotMatch(card('detail.probeReachable'), /lang="en"/);
  assert.doesNotMatch(s(renderOverview(summary, opts)), /lang="en"/);
});
test('group summaries count problems by level, in singular or plural, leaving out zeros', () => {
  const comp = (id, level) => ({ id, name: id, groupName: 'Asia', level, updatedAt: null });
  const items = [
    comp('a', 'operational'),
    comp('b', 'degraded'),
    comp('c', 'degraded'),
    comp('d', 'maintenance'),
    comp('e', 'outage'),
  ];
  const summaryText = (out) =>
    /<summary>([\s\S]*?)<\/summary>/
      .exec(out)[1]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const en = summaryText(s(renderComponentGroups([{ name: 'Asia', items }])));
  assert.match(en, /^Asia 5 components 1 outage 2 degraded 1 in maintenance\b/);
  assert.doesNotMatch(en, /not verified|\b0 /);
  assert.doesNotMatch(en, /[·–—]| - /);
  const es = summaryText(
    s(renderComponentGroups([{ name: 'Asia', items }], { t: createTranslator('es') })),
  );
  assert.match(es, /^Asia 5 componentes 1 caída 2 degradados 1 en mantenimiento\b/);
  const calm = summaryText(
    s(renderComponentGroups([{ name: 'Asia', items: [comp('a', 'operational')] }])),
  );
  assert.equal(calm, 'Asia 1 component Operational');
  const plural = summaryText(
    s(
      renderComponentGroups([
        { name: 'Asia', items: [comp('a', 'outage'), comp('b', 'outage'), comp('c', 'unknown')] },
      ]),
    ),
  );
  assert.match(plural, /3 components 2 outages 1 not verified/);
});
