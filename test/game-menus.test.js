import assert from 'node:assert/strict';
import test from 'node:test';

import { renderHangmanMenu } from '../src/games/hangman/view.js';
import { renderHexMenu } from '../src/games/hex/view.js';
import { renderSproutsMenu } from '../src/games/sprouts/view.js';
import { renderTicTacToeMenu } from '../src/games/tic-tac-toe/view.js';
import { setLocale } from '../src/i18n.js';
import { renderMenu } from '../src/screens/menu.js';

const renderMenus = () => [
  renderMenu(false, () => 0.5),
  renderTicTacToeMenu(false, () => 0.5),
  renderHexMenu(false, () => 0.5),
  renderSproutsMenu(false, () => 0.5),
  renderHangmanMenu(false),
];

test('game menus reuse the short catalog descriptions without aliases', () => {
  const descriptions = {
    en: [
      'Close boxes to claim them',
      'Line up three marks',
      'Join opposite sides',
      'Connect dots without crossing',
      'Guess before the drawing ends',
    ],
    es: [
      'Cierra cuadros para ganarlos',
      'Alinea tres marcas',
      'Une lados opuestos',
      'Conecta puntos sin cruzar',
      'Adivina antes de completar el dibujo',
    ],
  };

  for (const locale of ['en', 'es']) {
    setLocale(locale);
    renderMenus().forEach((html, index) => {
      assert.ok(html.includes(`<p class="note">${descriptions[locale][index]}</p>`));
      assert.doesNotMatch(html, /game-alias/);
      assert.equal((html.match(/class="note"/g) ?? []).length, 1);
    });
  }

  setLocale('en');
});
