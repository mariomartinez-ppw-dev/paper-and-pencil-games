import assert from 'node:assert/strict';
import test from 'node:test';

import Game from '../src/game/Game.js';
import { renderGame, renderGameOver, renderRestartConfirmation } from '../src/game/view.js';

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
  assert.match(html, /Pencil sound: On/);
  assert.match(html, /Classroom: Off/);
  assert.ok(html.indexOf('Return to main menu') < html.indexOf('Restart match'));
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

test('keeps the completed board behind a collapsible result dialog', () => {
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

  const html = renderGameOver(game);

  assert.match(html, /aria-label="Final game board"/);
  assert.match(html, /<dialog id="game-result"/);
  assert.match(html, /data-action="view-final-board" autofocus/);
  assert.match(html, /data-action="show-result"/);
  assert.match(html, /data-action="rematch"/);
  assert.match(html, /data-action="menu"/);
  assert.match(html, /&lt;Ada&gt; wins!/);
  assert.doesNotMatch(html, /<Ada>/);
  assert.doesNotMatch(html, /data-edge=/);
  assert.doesNotMatch(html, /data-action="open-game-options"/);
});
