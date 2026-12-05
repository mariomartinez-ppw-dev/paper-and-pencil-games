import assert from 'node:assert/strict';
import test from 'node:test';

import { renderMenu, renderPaperDetails } from '../src/screens/menu.js';

test('menu paper details stay decorative and render every page variation', () => {
  const pages = [];

  for (let index = 0; index < 5; index += 1) {
    const values = [index / 5, 0.5];
    const html = renderPaperDetails(() => values.shift() ?? 0.5);
    pages.push(html);

    assert.match(html, /class="paper-details" aria-hidden="true"/);
    assert.match(html, /class="paper-crease"/);
    assert.match(html, /class="paper-mark/);
    assert.doesNotMatch(html, /undefined|NaN/);
  }

  const details = pages.join('');
  assert.match(details, /data-sketch="star-trail"/);
  assert.match(details, /data-sketch="clouds"/);
  assert.match(details, /data-sketch="butterflies"/);
  assert.match(details, /data-sketch="tic-tac-toe"/);
  assert.match(details, /data-sketch="sprouts"/);
});

test('menu keeps its actions above the decorative paper', () => {
  const html = renderMenu(true, () => 0.5);

  assert.match(html, /class="center menu-page"/);
  assert.match(html, /data-action="resume"/);
  assert.match(html, /data-action="new"/);
  assert.match(html, /data-action="catalog"/);
  assert.doesNotMatch(html, /data-action="settings"/);
  assert.doesNotMatch(html, /data-action="credits"/);
  assert.ok(html.indexOf('paper-details') < html.indexOf('Dots &amp; Boxes'));
});
