import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderRules } from '../src/screens/static.js';

test('renders the four illustrated rules without interactive game controls', () => {
  setLocale('en');
  const html = renderRules();

  assert.match(html, /Join the dots, close the boxes, and take another turn!/);
  assert.match(html, /Draw a line/);
  assert.match(html, /Close a box/);
  assert.match(html, /Go again/);
  assert.match(html, /Equal counts tie/);
  assert.equal(html.match(/class="rules-step"/g)?.length, 4);
  const diagrams = [
    ...html.matchAll(/<svg class="rules-diagram dots-rules-board"[^>]*>(.*?)<\/svg>/g),
  ];
  assert.equal(diagrams.length, 4);
  const [, close, again, win] = diagrams.map(([, diagram]) => diagram);
  assert.equal(close.match(/width="1" height="1"/g)?.length, 1);
  assert.match(close, /class="rules-stroke dots-rules-latest" d="M1 2H2"/);
  assert.equal(again.match(/>P1</g)?.length, 1);
  assert.match(again, /class="rules-stroke dots-rules-latest"/);
  assert.equal(win.match(/width="1" height="1"/g)?.length, 4);
  assert.match(html, />P1</);
  assert.match(html, />P2</);
  assert.doesNotMatch(html, /data-edge=/);
  assert.match(html, /data-action="menu"/);
});

test('localizes all rule copy and player marks in Spanish', () => {
  setLocale('es');
  const html = renderRules();

  assert.match(html, /¡Une los puntos, cierra las cajas y juega otra vez!/);
  assert.match(html, /Traza una línea/);
  assert.match(html, /Cierra una caja/);
  assert.match(html, /Juega otra vez/);
  assert.match(html, /Cómo ganar/);
  assert.match(html, /Si hay igualdad, empatan/);
  assert.match(html, />J1</);
  assert.match(html, />J2</);

  setLocale('en');
});
