import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderCatalog } from '../src/screens/catalog.js';

test('renders all available games and their active states', () => {
  setLocale('en');
  const html = renderCatalog({ 'dots-and-boxes': true, 'tic-tac-toe': false }, () => 0.5);

  assert.match(html, /Paper &amp; Pencil Games/);
  assert.match(html, /data-game="dots-and-boxes"/);
  assert.match(html, /Game in progress/);
  assert.match(html, /Tic-Tac-Toe/);
  assert.match(html, /data-game="tic-tac-toe"/);
  assert.match(html, /data-game="hex"/);
  assert.match(html, /Connect your sides/);
  assert.doesNotMatch(html, /Coming soon/);
  assert.match(html, /data-action="settings"/);
  assert.match(html, /data-action="credits"/);
});

test('localizes catalog subtitles and statuses', () => {
  setLocale('es');
  const html = renderCatalog({ 'tic-tac-toe': true }, () => 0.5);

  assert.match(html, /La Hormiguita/);
  assert.match(html, /Tres en raya/);
  assert.match(html, /Conecta tus lados/);
  assert.match(html, /Partida en curso/);
  assert.doesNotMatch(html, /Próximamente/);

  setLocale('en');
});
