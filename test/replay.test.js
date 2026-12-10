import assert from 'node:assert/strict';
import test from 'node:test';

import Game from '../src/game/Game.js';
import { hasReplay, replayFrame, replaySpeeds } from '../src/game/replay.js';
import HexGame from '../src/games/hex/Game.js';
import SproutsGame from '../src/games/sprouts/Game.js';
import TicTacToeGame from '../src/games/tic-tac-toe/Game.js';

const players = [
  { id: 'one', name: 'One', color: '#ff004d' },
  { id: 'two', name: 'Two', color: '#29adff' },
];

test('reconstructs Dots & Boxes without mutating the completed source', () => {
  const source = new Game(2, players);
  source.first = source.turn = 0;
  for (const move of [
    ['h', 0, 0],
    ['v', 0, 0],
    ['v', 0, 1],
    ['h', 1, 0],
  ]) {
    source.play(...move);
  }
  const snapshot = structuredClone(source);
  const middle = replayFrame('dots', source, 2);
  const final = replayFrame('dots', source, source.moves.length);

  assert.equal(hasReplay(source), true);
  assert.equal(Object.keys(middle.edges).length, 2);
  assert.deepEqual(final.edges, source.edges);
  assert.deepEqual(final.boxes, source.boxes);
  assert.deepEqual(final.scores, source.scores);
  assert.deepEqual(structuredClone(source), snapshot);
});

test('reconstructs Tic-Tac-Toe at any move', () => {
  const source = new TicTacToeGame(players, () => 0);
  for (const cell of [0, 3, 1, 4, 2]) source.play(cell);

  assert.deepEqual(replayFrame('tic-tac-toe', source, 3).board, [
    0,
    0,
    null,
    1,
    null,
    null,
    null,
    null,
    null,
  ]);
  assert.deepEqual(replayFrame('tic-tac-toe', source, 5).winningLine, [0, 1, 2]);
});

test('replays the Hex swap as an explicit action', () => {
  const source = new HexGame(7, players, () => 0);
  source.play(8);
  source.play(8);
  source.play(9);
  source.done = true;

  const swapped = replayFrame('hex', source, 2);
  assert.equal(swapped.board[8], 1);
  assert.deepEqual(swapped.sides, ['vertical', 'horizontal']);
  assert.deepEqual(swapped.swap, { available: false, decided: true, decision: 'swap' });
});

test('replays Sprouts with the exact stored curve coordinates', () => {
  const source = new SproutsGame(2, players, () => 0.5);
  source.hasLegalMove = () => false;
  source.play(0, 1);

  const frame = replayFrame('sprouts', source, 1);
  assert.deepEqual(frame.curves[0].points, source.curves[0].points);
  assert.deepEqual(frame.spots, source.spots);
});

test('rejects unavailable legacy replays and exposes the agreed speeds', () => {
  assert.equal(hasReplay({ done: true, moves: null }), false);
  assert.deepEqual(replaySpeeds, [0.5, 1, 2]);
});
