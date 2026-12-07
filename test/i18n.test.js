import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, MESSAGES } from '../src/i18n/messages.js';
import { createTranslator, detectLanguage } from '../src/i18n/translate.js';
import { GAMES, WEB_SERVICES } from '../src/services.js';

test('both languages define exactly the same keys', () => {
  assert.deepEqual(Object.keys(MESSAGES.es).sort(), Object.keys(MESSAGES.en).sort());
});
test('translations keep the same placeholders', () => {
  const ph = (s) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const k of Object.keys(MESSAGES.en))
    assert.deepEqual(ph(MESSAGES.es[k]), ph(MESSAGES.en[k]), k);
});
test('no message uses em or en dashes', () => {
  for (const lang of LANGUAGES)
    for (const [k, v] of Object.entries(MESSAGES[lang])) assert.ok(!/[–—]/.test(v), `${lang}.${k}`);
});
test('createTranslator fills placeholders', () => {
  assert.equal(createTranslator('es')('overview.incidents', { n: 2 }), 'Incidentes activos (2)');
});
test('createTranslator falls back to English, then to the key', () => {
  const t = createTranslator('fr');
  assert.equal(t('level.outage'), 'Outage');
  assert.equal(t('no.such.key'), 'no.such.key');
});
test('detectLanguage prefers a valid stored choice, then the browser languages', () => {
  assert.equal(detectLanguage({ stored: 'es', navigatorLanguages: ['en-US'] }), 'es');
  assert.equal(detectLanguage({ stored: 'xx', navigatorLanguages: ['es-CR', 'en'] }), 'es');
  assert.equal(detectLanguage({ stored: null, navigatorLanguages: ['fr-FR', 'en-GB'] }), 'en');
  assert.equal(detectLanguage({}), 'en');
});
test('every registry category and every level has a label in both languages', () => {
  const keys = [
    ...new Set([...GAMES, ...WEB_SERVICES].map((s) => `category.${s.category}`)),
    ...['operational', 'degraded', 'outage', 'maintenance', 'reachable', 'unknown'].map(
      (l) => `level.${l}`,
    ),
  ];
  for (const lang of LANGUAGES)
    for (const k of keys) assert.equal(typeof MESSAGES[lang][k], 'string', `${lang}.${k}`);
});
test('every linkLabel in the registry is a message in both languages', () => {
  const keys = new Set(['link.statusPage']);
  for (const s of [...GAMES, ...WEB_SERVICES]) if (s.linkLabel) keys.add(s.linkLabel);
  assert.ok(keys.size >= 2);
  for (const lang of LANGUAGES)
    for (const k of keys) assert.equal(typeof MESSAGES[lang][k], 'string', `${lang}.${k}`);
});
test('the language switch names the other language in that language', () => {
  assert.equal(createTranslator('en')('header.switchLanguage'), 'Español');
  assert.equal(createTranslator('es')('header.switchLanguage'), 'English');
});
test('Spanish says a probed site responds rather than calling it accessible', () => {
  assert.equal(createTranslator('es')('level.reachable'), 'Responde');
  for (const [k, v] of Object.entries(MESSAGES.es)) assert.doesNotMatch(v, /accesible/i, k);
});
test('an unreachable status API has its own detail in both languages', () => {
  assert.equal(
    createTranslator('en')('detail.statuspageUnreachable'),
    'Could not reach the status API.',
  );
  assert.equal(
    createTranslator('es')('detail.statuspageUnreachable'),
    'No se pudo contactar la API de estado.',
  );
});
test('every singular form pairs with a plural that takes {n}', () => {
  const singular = Object.keys(MESSAGES.en).filter((k) => k.endsWith('One'));
  assert.ok(singular.length >= 4);
  for (const k of singular) {
    const plural = k.slice(0, -3);
    for (const lang of LANGUAGES) {
      assert.match(MESSAGES[lang][plural], /\{n\}/, `${lang}.${plural}`);
      assert.doesNotMatch(MESSAGES[lang][k], /\{n\}/, `${lang}.${k}`);
    }
  }
});
