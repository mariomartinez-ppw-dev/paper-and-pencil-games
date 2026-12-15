import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import { renderCatalog } from '../src/screens/catalog.js';

test('renders all available games without progress labels', () => {
  setLocale('en');
  const html = renderCatalog(() => 0.5);

  assert.match(html, /Paper &amp; Pencil Games/);
  assert.doesNotMatch(html, /<p class="note">|Pick a game\. Share the pencil\./);
  assert.match(html, /data-game="dots-and-boxes"/);
  assert.match(html, /Close boxes to claim them/);
  assert.doesNotMatch(html, /Game in progress/);
  assert.match(html, /Tic-Tac-Toe/);
  assert.match(html, /data-game="tic-tac-toe"/);
  assert.match(html, /data-game="hex"/);
  assert.match(html, /Join opposite sides/);
  assert.match(html, /data-game="sprouts"/);
  assert.match(html, /Connect dots without crossing/);
  assert.match(html, /data-game="hangman"/);
  assert.doesNotMatch(html, /Coming soon/);
  assert.match(html, /data-action="settings"/);
  assert.match(html, /data-action="credits"/);
});

test('localizes catalog descriptions without a tagline', () => {
  setLocale('es');
  const html = renderCatalog(() => 0.5);

  assert.doesNotMatch(html, /<p class="note">|Elige un juego\. Comparte el lápiz\./);
  assert.match(html, /Cierra cuadros para ganarlos/);
  assert.match(html, /Alinea tres marcas/);
  assert.match(html, /Une lados opuestos/);
  assert.match(html, /Conecta puntos sin cruzar/);
  assert.match(html, /Adivina antes de completar el dibujo/);
  assert.doesNotMatch(html, /Partida en curso/);
  assert.doesNotMatch(html, /Próximamente/);

  setLocale('en');
});
