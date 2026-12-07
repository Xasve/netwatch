import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, html, raw } from '../src/lib/html.js';

test('escapeHtml escapes the five HTML-significant characters', () => {
  assert.equal(
    escapeHtml(`<a href="x">'&'</a>`),
    '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
  );
});
test('escapeHtml renders null and undefined as an empty string', () => {
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(undefined), '');
});
test('html escapes interpolated strings', () => {
  assert.equal(
    String(html`<p>${'<img src=x onerror=alert(1)>'}</p>`),
    '<p>&lt;img src=x onerror=alert(1)&gt;</p>',
  );
});
test('html does not double-escape nested fragments or raw markup', () => {
  assert.equal(
    String(html`<p>${html`<b>${'a&b'}</b>`}${raw('<br>')}</p>`),
    '<p><b>a&amp;b</b><br></p>',
  );
});
test('html joins arrays without commas and drops null, undefined and false', () => {
  assert.equal(
    String(html`<ul>${['<x>', html`<li>y</li>`]}${null}${undefined}${false}</ul>`),
    '<ul>&lt;x&gt;<li>y</li></ul>',
  );
});
