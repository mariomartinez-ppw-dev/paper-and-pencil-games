import assert from 'node:assert/strict';
import test from 'node:test';

import TicTacToeGame from '../src/games/tic-tac-toe/Game.js';
import {
  renderTicTacToeGame,
  renderTicTacToeMenu,
  renderTicTacToeRules,
} from '../src/games/tic-tac-toe/view.js';
import { setLocale } from '../src/i18n.js';

const players = [
  { id: 'one', name: '<One>', color: '#FF004D' },
  { id: 'two', name: 'Two', color: '#29ADFF' },
];
const session = { playerIds: ['one', 'two'], wins: [3, 2], draws: 1 };

test('renders an accessible board, session score, symbols, and escaped names', () => {
  setLocale('en');
  const game = new TicTacToeGame(players, () => 0);
  game.play(0);
  game.play(4);
  const html = renderTicTacToeGame(game, session);

  assert.match(html, /&lt;One&gt;/);
  assert.match(html, /Symbol X/);
  assert.match(html, /Session · Draws: 1/);
  assert.match(html, /ttt-grid/);
  assert.match(html, /ttt-score/);
  const marks = [...html.matchAll(/<svg class="ttt-mark"[^>]*>/g)].map(([mark]) => mark);
  assert.equal(marks.length, 2);
  assert.match(marks[0], /stroke="#FF004D" stroke-linecap="round"/);
  assert.match(marks[1], /stroke="#29ADFF" stroke-linecap="round"/);
  assert.match(html, /data-cell="1"/);
  assert.match(html, /Empty cell, row 1, column 2/);
  assert.doesNotMatch(html, /game-result/);
});

test('offers the in-game color selector without the opponent color', () => {
  setLocale('en');
  const game = new TicTacToeGame(players, () => 0);
  const html = renderTicTacToeGame(game, session, false, new Set([0]));

  assert.match(html, /data-action="toggle-tic-tac-toe-color" data-i="0"/);
  assert.match(html, /id="ttt-color-selector-0"/);
  assert.match(html, /data-ttt-game-color="#FF004D" data-i="0">✓/);
  assert.doesNotMatch(html, /data-ttt-game-color="#29ADFF" data-i="0"/);
  assert.match(html, /aria-label="Close color selector"/);
});

test('renders the winning line and mirrored result actions after a win', () => {
  const game = new TicTacToeGame(players, () => 0);
  game.board = [0, 0, null, 1, 1, null, null, null, null];
  game.turn = 0;
  game.play(2);
  const html = renderTicTacToeGame(game, session, true);

  assert.match(html, /class="ttt-winning-line"[^>]* stroke-linecap="round"/);
  assert.doesNotMatch(html, /class="result-player"/);
  assert.doesNotMatch(html, /Session wins/);
  assert.match(html, /class="ttt-score"[^>]*><strong>3<\/strong>/);
  assert.doesNotMatch(html, /Session draws|class="result-scores"/);
  assert.match(html, /class="ttt-draws">Session · Draws: 1<\/p>/);
  assert.equal((html.match(/>Menu</g) ?? []).length, 2);
  assert.equal((html.match(/data-action="tic-tac-toe-rematch"/g) ?? []).length, 2);
  assert.equal((html.match(/data-action="view-final-board"/g) ?? []).length, 2);
  assert.equal((html.match(/data-action="replay-open"/g) ?? []).length, 2);
  assert.equal((html.match(/class="ttt-cell"[^>]* disabled/g) ?? []).length, 9);
});

test('renders the game menu and localized static rules', () => {
  setLocale('es');
  const menu = renderTicTacToeMenu(true, () => 0.5);
  const rules = renderTicTacToeRules();

  assert.match(menu, /Continuar partida/);
  assert.match(menu, /Alinea tres marcas/);
  assert.doesNotMatch(menu, /Tres en raya|game-alias/);
  assert.match(rules, /class="static-page rules-page tic-tac-toe-rules-page"/);
  assert.match(rules, /X empieza/);
  assert.match(rules, /tres en una fila, columna o diagonal/);
  assert.match(rules, /¿Tablero lleno y sin línea\? Es un empate\./);
  assert.equal(rules.match(/class="ttt-rules-winning-line"/g)?.length, 1);
  assert.doesNotMatch(rules, /data-cell/);
  setLocale('en');
});
