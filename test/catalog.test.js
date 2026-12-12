import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderCatalog } from '../src/screens/catalog.js';

test('renders all available games without progress labels', () => {
  setLocale('en');
  const html = renderCatalog(() => 0.5);

  assert.match(html, /Paper &amp; Pencil Games/);
  assert.match(html, /data-game="dots-and-boxes"/);
  assert.doesNotMatch(html, /Game in progress/);
  assert.match(html, /Tic-Tac-Toe/);
  assert.match(html, /data-game="tic-tac-toe"/);
  assert.match(html, /data-game="hex"/);
  assert.match(html, /Connect your sides/);
  assert.match(html, /data-game="sprouts"/);
  assert.match(html, /Grow without crossing/);
  assert.match(html, /data-game="hangman"/);
  assert.doesNotMatch(html, /Coming soon/);
  assert.match(html, /data-action="settings"/);
  assert.match(html, /data-action="credits"/);
});

test('localizes catalog subtitles', () => {
  setLocale('es');
  const html = renderCatalog(() => 0.5);

  assert.match(html, /La Hormiguita/);
  assert.match(html, /Tres en raya/);
  assert.match(html, /Conecta tus lados/);
  assert.match(html, /Crece sin cruzar/);
  assert.match(html, /Adivina la palabra oculta/);
  assert.doesNotMatch(html, /Partida en curso/);
  assert.doesNotMatch(html, /Próximamente/);

  setLocale('en');
});
