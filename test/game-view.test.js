import assert from 'node:assert/strict';
import test from 'node:test';

import Game from '../src/game/Game.js';
import { renderGame } from '../src/game/view.js';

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
});
