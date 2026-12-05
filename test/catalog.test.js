import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderCatalog } from '../src/screens/catalog.js';

test('renders an available Dots & Boxes card and a non-interactive Tic-Tac-Toe card', () => {
  setLocale('en');
  const html = renderCatalog(true, () => 0.5);

  assert.match(html, /Paper &amp; Pencil Games/);
  assert.match(html, /data-game="dots-and-boxes"/);
  assert.match(html, /Game in progress/);
  assert.match(html, /Tic-Tac-Toe/);
  assert.match(html, /Coming soon/);
  assert.doesNotMatch(html, /data-game="tic-tac-toe"/);
  assert.match(html, /data-action="settings"/);
  assert.match(html, /data-action="credits"/);
});

test('localizes catalog subtitles and statuses', () => {
  setLocale('es');
  const html = renderCatalog(false, () => 0.5);

  assert.match(html, /La Hormiguita/);
  assert.match(html, /Tres en raya/);
  assert.match(html, /Próximamente/);
  assert.doesNotMatch(html, /Partida en curso/);

  setLocale('en');
});
