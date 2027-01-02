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

test('renders an accessible board and player symbols without session scores during play', () => {
  setLocale('en');
  const game = new TicTacToeGame(players, () => 0);
  game.play(0);
  game.play(4);
  const html = renderTicTacToeGame(game, session);

  assert.match(html, /&lt;One&gt;/);
  assert.match(html, /Symbol X/);
  assert.doesNotMatch(html, /ttt-draws|ttt-score/);
  assert.match(html, /ttt-grid/);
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
  assert.match(rules, /<h3>2\. Forma una línea<\/h3>/);
  const diagrams = [...rules.matchAll(/<svg class="ttt-rules-board"[^>]*>(.*?)<\/svg>/g)];
  assert.equal(diagrams.length, 3);
  const [, [, win], [, draw]] = diagrams;
  assert.equal(rules.match(/ttt-rules-winning-line/g)?.length, 1);
  assert.match(win, /class="rules-stroke ttt-rules-winning-line" d="M\.14 1\.5Q[^"]+2\.86 1\.5"/);
  const marks = (diagram) =>
    [
      ...diagram.matchAll(/translate\((\S+) (\S+)\)"><path class="[^"]*ttt-rules-mark-([xo])"/g),
    ].map(([, x, y, symbol]) => `${symbol} ${x} ${y}`);
  assert.deepEqual(marks(win), ['o 1.5 0.5', 'x 0.5 1.5', 'x 1.5 1.5', 'x 2.5 1.5', 'o 2.5 2.5']);
  assert.deepEqual(
    marks(draw)
      .map((mark) => mark[0])
      .join(''),
    'xoxxoooxx',
  );
  assert.doesNotMatch(rules, /data-cell/);
  setLocale('en');
});
