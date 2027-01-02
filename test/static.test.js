import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderRules } from '../src/screens/static.js';

test('renders the four illustrated rules without interactive game controls', () => {
  setLocale('en');
  const html = renderRules();

  assert.match(html, /Join the dots, close the boxes, and take another turn!/);
  assert.match(html, /<h3>1\. Draw a line<\/h3>/);
  assert.match(html, /<h3>2\. Close a box<\/h3>/);
  assert.match(html, /<h3>3\. Go again<\/h3>/);
  assert.match(html, /<h3>4\. Win<\/h3>/);
  assert.match(html, /Equal counts tie/);
  assert.equal(html.match(/class="rules-step"/g)?.length, 4);
  const diagrams = [
    ...html.matchAll(/<svg class="rules-diagram dots-rules-board"[^>]*>(.*?)<\/svg>/g),
  ];
  assert.equal(diagrams.length, 4);
  const [draw, close, again, win] = diagrams.map(([, diagram]) => diagram);
  assert.match(draw, /class="dots-rules-label" x="60" y="52">P1</);
  assert.deepEqual(
    [draw, close, again, win].map((diagram) => diagram.match(/class="rabbit-point"/g)?.length),
    [4, 4, 6, 9],
  );
  assert.match(again, /class="rabbit-grid dots-rules-guide"/);
  assert.match(close, /class="rabbit-grid dots-rules-move" d="M40 65Q[^"]+80 65"/);
  assert.match(again, /class="rabbit-grid dots-rules-move" d="M100 25Q[^"]+100 65"/);
  assert.equal(close.match(/class="dots-rules-hatch"/g)?.length, 1);
  const winningHatches = [...win.matchAll(/class="dots-rules-hatch(?: blue)?" d="([^"]+)"/g)];
  assert.equal(new Set(winningHatches.map(([, path]) => path)).size, 4);
  assert.equal(html.match(/>P1</g)?.length, 6);
  assert.match(
    win,
    /class="dots-rules-hatch blue"[^>]+transform="translate\(40 0\) scale\(-1 1\)"/,
  );
  assert.match(win, /class="dots-rules-label" x="20" y="20">P2</);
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
