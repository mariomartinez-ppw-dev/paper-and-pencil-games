import assert from 'node:assert/strict';
import test from 'node:test';

import Game from '../src/game/Game.js';
import {
  renderGame,
  renderGameOptions,
  renderGameOver,
  renderRestartConfirmation,
} from '../src/game/view.js';
import { setLocale } from '../src/i18n.js';

test('renders conquered boxes without exposed rounded corners and hides controls in a dialog', () => {
  const players = [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ];
  const game = new Game(2, players);
  game.boxes = { '0-0': 0 };
  game.edges = { 'h-0-0': 0 };
  game.scores = [1, 0];

  const html = renderGame(game, { sound: true, ambient: false });

  assert.doesNotMatch(html, /<rect/);
  assert.doesNotMatch(html, /stroke="var\(--ink\)" stroke-width="9"/);
  assert.match(html, /stroke="#ff004d" stroke-width="6"/);
  assert.match(html, /<dialog id="game-options"/);
  assert.match(html, /data-action="open-game-options"/);
  assert.match(html, /Move and box capture sounds: On/);
  assert.match(html, /Classroom ambience: Off/);
  assert.match(html, /Restart match<\/button><\/div><dialog/);
  assert.match(
    html,
    /<\/section><\/div>\s*<\/div>\s*<\/div>\s*<button type="button" class="game-options-exit" data-action="pause">Exit to menu<\/button>/,
  );
});

test('configures the shared options menu for a specific game', () => {
  setLocale('en');
  const html = renderGameOptions({ sound: true, ambient: false }, { gameId: 'hangman' });

  assert.match(html, /data-action="hangman-menu">Exit to menu/);
  assert.match(
    html,
    /<section class="settings-section game-options-section" aria-labelledby="game-options-sound">\s*<h3 id="game-options-sound">Sound<\/h3>[\s\S]*data-sound-setting="hangmanKeySound"[\s\S]*Classroom ambience: Off<\/button>\s*<\/section>/,
  );
  assert.doesNotMatch(html, /data-action="pause"|Restart match/);
});

test('asks both named players to confirm a restart from their side', () => {
  const game = new Game(3, [
    { name: '<Ada>', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);

  const html = renderRestartConfirmation(game, new Set([0]));

  assert.match(html, /All lines and captured boxes will be lost/);
  assert.match(html, /&lt;Ada&gt;/);
  assert.doesNotMatch(html, /<Ada>/);
  assert.match(html, /data-i="0" disabled/);
  assert.match(html, /data-i="1"/);
  assert.match(html, /Waiting for the other player/);
});

test('only offers a match restart after the first move', () => {
  const game = new Game(3, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);

  assert.doesNotMatch(renderGame(game, { sound: true, ambient: true }), /Restart match/);

  game.play('h', 0, 0);

  assert.match(renderGame(game, { sound: true, ambient: true }), /Restart match/);
});

test('colors only the active player border with that player ink', () => {
  const game = new Game(3, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#29adff' },
  ]);
  game.turn = 0;

  const firstTurn = renderGame(game, { sound: true, ambient: true });

  assert.match(
    firstTurn,
    /class="player bottom active[^"]*" style="--player-border:[^"]*%23ff004d/,
  );
  assert.doesNotMatch(firstTurn, /class="player top [^"]*" style="--player-border/);
  assert.match(firstTurn, />Your turn<\/small>/);
  assert.match(firstTurn, />Waiting<\/small>/);

  game.turn = 1;
  const secondTurn = renderGame(game, { sound: true, ambient: true });

  assert.match(secondTurn, /class="player top active[^"]*" style="--player-border:[^"]*%2329adff/);
  assert.doesNotMatch(secondTurn, /class="player bottom [^"]*" style="--player-border/);

  game.done = true;
  assert.doesNotMatch(
    renderGameOver(game),
    /class="player (?:top|bottom) active|style="--player-border/,
  );
});

test('marks only the latest line after the sixth move', () => {
  const game = new Game(3, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);
  const moves = [
    ['h', 0, 0],
    ['h', 0, 1],
    ['h', 1, 0],
    ['h', 1, 1],
    ['v', 0, 0],
    ['v', 0, 1],
  ];

  for (const move of moves.slice(0, 5)) game.play(...move);
  assert.doesNotMatch(renderGame(game, { sound: true, ambient: true }), /data-last-move/);

  game.play(...moves[5]);
  const html = renderGame(game, { sound: true, ambient: true });
  assert.equal(html.match(/data-last-move data-wobble-paths/g)?.length, 1);
  assert.equal(html.match(/data-wobble-paths/g)?.length, 1);
  assert.equal(html.match(/data-last-move-outline/g)?.length, 1);

  game.done = true;
  assert.doesNotMatch(renderGame(game, { sound: true, ambient: true }), /data-last-move/);
});

test('offers an in-game color selector without the opponent color', () => {
  const game = new Game(3, [
    { name: 'Ada', color: '#ffec27' },
    { name: 'Linus', color: '#1d2b53' },
  ]);

  const html = renderGame(game, { sound: true, ambient: true }, '', 0, new Set([0]));

  assert.match(html, /data-action="toggle-color" data-i="0"/);
  assert.match(html, /class="player bottom [^"]*color-open"/);
  assert.match(html, /id="color-selector-0"/);
  assert.match(html, /class="color-selector-close"[^>]*aria-label="Close color selector"/);
  assert.match(html, /data-game-color="#FFEC27" data-i="0">✓/);
  assert.doesNotMatch(html, /data-game-color="#1D2B53" data-i="0"/);
});

test('uses dark text on a box captured with light ink', () => {
  const game = new Game(2, [
    { name: 'Ada', color: '#ffec27' },
    { name: 'Linus', color: '#1d2b53' },
  ]);
  game.boxes = { '0-0': 0 };

  const html = renderGame(game, { sound: true, ambient: true });

  assert.match(html, /fill="#111111"[^>]*>AD<\/text>/);
});

test('renders a centered and escaped streak message for the scoring player', () => {
  const game = new Game(2, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);

  const html = renderGame(game, { sound: true, ambient: false }, '<Great streak!>', 1);

  assert.match(html, /class="toast" role="status" aria-live="polite"/);
  assert.match(html, /class="toast-message top"/);
  assert.match(html, /&lt;Great streak!&gt;/);
  assert.doesNotMatch(html, /<Great streak!>/);
});

test('shows complementary, mirrored results and actions over the completed board', () => {
  setLocale('en');
  const game = new Game(2, [
    { name: '<Ada>', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);
  game.first = 0;
  game.turn = 0;
  game.edges = { 'h-0-0': 0, 'h-1-0': 1, 'v-0-0': 0, 'v-0-1': 0 };
  game.boxes = { '0-0': 0 };
  game.scores = [1, 0];
  game.done = true;
  game.moves = [
    { direction: 'h', row: 0, column: 0 },
    { direction: 'h', row: 1, column: 0 },
    { direction: 'v', row: 0, column: 0 },
    { direction: 'v', row: 0, column: 1 },
  ];

  const html = renderGameOver(game);

  assert.match(html, /aria-label="Final game board"/);
  assert.match(html, /<dialog id="game-result"/);
  assert.match(html, /class="result-face top"[^>]*data-result-side="1"/);
  assert.match(html, /class="result-face bottom"[^>]*data-result-side="0"/);
  const tilts = [...html.matchAll(/--result-tilt:([-\d.]+)deg/g)].map((match) => +match[1]);
  assert.equal(tilts.length, 2);
  assert.ok(tilts[0] * tilts[1] < 0);
  assert.match(html, /You won!/);
  assert.match(html, /You lost/);
  assert.doesNotMatch(html, /class="result-player"/);
  assert.match(html, /Your score[\s\S]*1/);
  assert.match(html, /Linus's score[\s\S]*0/);
  assert.equal(html.match(/data-action="show-result"/g)?.length, 2);
  assert.equal(html.match(/data-action="view-final-board"/g)?.length, 2);
  assert.equal(html.match(/data-action="replay-open"/g)?.length, 2);
  assert.equal(html.match(/data-action="rematch"/g)?.length, 2);
  assert.equal(html.match(/data-action="menu"/g)?.length, 2);
  assert.doesNotMatch(html, /<Ada>/);
  assert.doesNotMatch(html, /data-edge=/);
  assert.doesNotMatch(html, /data-action="open-game-options"/);
});

test('shows a draw from both player orientations in Spanish', () => {
  setLocale('es');
  const game = new Game(2, [
    { name: 'Ada', color: '#ff004d' },
    { name: 'Linus', color: '#1d2b53' },
  ]);
  game.scores = [1, 1];
  game.done = true;

  const html = renderGameOver(game);

  assert.equal(html.match(/¡Empate!/g)?.length, 2);
  assert.equal(html.match(/Tu puntuación/g)?.length, 2);
  assert.match(html, /Puntuación de Ada/);
  assert.match(html, /Puntuación de Linus/);
  assert.equal(html.match(/Ver tablero final/g)?.length, 2);
  assert.equal(html.match(/Revancha/g)?.length, 2);
  assert.equal(html.match(/>Menú</g)?.length, 2);

  setLocale('en');
});
