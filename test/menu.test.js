import assert from 'node:assert/strict';
import test from 'node:test';

import { renderMenu, renderPaperDetails } from '../src/screens/menu.js';

test('menu paper details stay decorative and render every page variation', () => {
  for (let index = 0; index < 5; index += 1) {
    const values = [index / 5, 0.5];
    const html = renderPaperDetails(() => values.shift() ?? 0.5);

    assert.match(html, /class="paper-details" aria-hidden="true"/);
    assert.match(html, /class="paper-crease"/);
    assert.match(html, /class="paper-mark/);
    assert.doesNotMatch(html, /undefined|NaN/);
  }
});

test('menu keeps its actions above the decorative paper', () => {
  const html = renderMenu(true, () => 0.5);

  assert.match(html, /class="center menu-page"/);
  assert.match(html, /data-action="resume"/);
  assert.match(html, /data-action="new"/);
  assert.ok(html.indexOf('paper-details') < html.indexOf('Dots &amp; Boxes'));
});
