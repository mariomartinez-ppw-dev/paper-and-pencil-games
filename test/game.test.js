import assert from 'node:assert/strict';
import test from 'node:test';

import Game, { hydrateGame } from '../src/game/Game.js';

const players = [
  { id: 'one', name: 'One', color: '#ff0000' },
  { id: 'two', name: 'Two', color: '#0000ff' },
];

function newGame(size = 3) {
  const game = new Game(size, players);
  game.turn = 0;
  game.first = 0;
  return game;
}

test('starts with an empty board and zero scores', () => {
  const game = newGame();

  assert.deepEqual(game.edges, {});
  assert.deepEqual(game.moves, []);
  assert.equal(game.lastMove, null);
  assert.deepEqual(game.boxes, {});
  assert.deepEqual(game.scores, [0, 0]);
  assert.equal(game.turn, 0);
  assert.equal(game.done, false);
});

test('accepts a valid edge and passes the turn when no box is completed', () => {
  const game = newGame();
  const result = game.play('h', 0, 0);

  assert.deepEqual(result, { count: 0, ended: 0, p: 0, done: false });
  assert.equal(game.edges['h-0-0'], 0);
  assert.deepEqual(game.moves, [{ direction: 'h', row: 0, column: 0 }]);
  assert.equal(game.lastMove, 'h-0-0');
  assert.equal(game.turn, 1);
});

test('rejects duplicate, malformed, and out-of-bounds moves', () => {
  const game = newGame();
  game.play('h', 0, 0);
  const snapshot = structuredClone(game);

  assert.equal(game.play('h', 0, 0), null);
  assert.equal(game.play('diagonal', 0, 0), null);
  assert.equal(game.play('h', -1, 0), null);
  assert.equal(game.play('v', 2, 0), null);
  assert.equal(game.play('h', 0.5, 0), null);
  assert.deepEqual(structuredClone(game), snapshot);
});

test('hydrates the latest move for current and legacy saved games', () => {
  const current = hydrateGame({
    ...newGame(),
    edges: { 'h-0-0': 0, 'v-0-0': 1 },
    lastMove: 'h-0-0',
  });
  const legacyValue = {
    ...newGame(),
    edges: { 'h-0-0': 0, 'v-0-0': 1 },
  };
  delete legacyValue.lastMove;
  const legacy = hydrateGame(legacyValue);

  assert.equal(current.lastMove, 'h-0-0');
  assert.equal(legacy.lastMove, 'v-0-0');
});

test('awards a completed box and keeps the scoring player turn', () => {
  const game = newGame(2);
  game.edges = { 'h-0-0': 1, 'v-0-0': 1, 'v-0-1': 0 };
  game.turn = 0;

  const result = game.play('h', 1, 0);

  assert.equal(result.count, 1);
  assert.equal(game.boxes['0-0'], 0);
  assert.deepEqual(game.scores, [1, 0]);
  assert.equal(game.turn, 0);
  assert.equal(game.done, true);
});

test('completes and awards two adjacent boxes with one shared edge', () => {
  const game = newGame(3);
  game.edges = {
    'h-0-0': 1,
    'h-1-0': 1,
    'v-0-0': 1,
    'h-0-1': 1,
    'h-1-1': 1,
    'v-0-2': 1,
  };

  const result = game.play('v', 0, 1);

  assert.equal(result.count, 2);
  assert.deepEqual(game.boxes, { '0-0': 0, '0-1': 0 });
  assert.deepEqual(game.scores, [2, 0]);
  assert.equal(game.turn, 0);
  assert.equal(game.done, false);
});

test('tracks the running streak and reports it when it ends', () => {
  const game = newGame(4);
  game.streak = 2;
  game.edges = { 'h-0-0': 1, 'v-0-0': 1, 'v-0-1': 0 };

  const scoringMove = game.play('h', 1, 0);
  assert.equal(scoringMove.ended, 0);
  assert.equal(game.streak, 3);
  assert.equal(game.scores[0], 1);

  const endingMove = game.play('h', 3, 0);
  assert.equal(endingMove.ended, 3);
  assert.equal(game.streak, 0);
});

test('rejects further moves after the game is complete', () => {
  const game = newGame(2);
  game.edges = { 'h-0-0': 0, 'v-0-0': 1, 'v-0-1': 0 };
  game.play('h', 1, 0);

  assert.equal(game.done, true);
  assert.equal(game.play('h', 0, 0), null);
});

test('restarts the board with the same setup and starting player', () => {
  const game = newGame(3);
  game.play('h', 0, 0);
  game.boxes = { '0-0': 1 };
  game.scores = [0, 1];
  game.streak = 1;
  game.done = true;

  game.restart();

  assert.equal(game.n, 3);
  assert.equal(game.players, players);
  assert.equal(game.first, 0);
  assert.equal(game.turn, 0);
  assert.deepEqual(game.edges, {});
  assert.deepEqual(game.moves, []);
  assert.equal(game.lastMove, null);
  assert.deepEqual(game.boxes, {});
  assert.deepEqual(game.scores, [0, 0]);
  assert.equal(game.streak, 0);
  assert.equal(game.done, false);
});

test('claims every closed box during a rapid sequence of moves', () => {
  const game = newGame(4);
  const moves = [];
  for (let row = 0; row < game.n; row++) {
    for (let column = 0; column < game.n - 1; column++) moves.push(['h', row, column]);
  }
  for (let row = 0; row < game.n - 1; row++) {
    for (let column = game.n - 1; column >= 0; column--) moves.push(['v', row, column]);
  }

  for (const move of moves) {
    game.play(...move);
    for (let row = 0; row < game.n - 1; row++) {
      for (let column = 0; column < game.n - 1; column++) {
        const box = `${row}-${column}`;
        const closed = [
          ['h', row, column],
          ['h', row + 1, column],
          ['v', row, column],
          ['v', row, column + 1],
        ].every((edge) => game.key(...edge) in game.edges);
        if (closed) assert.ok(box in game.boxes, `closed box ${box} was not claimed`);
      }
    }
    assert.equal(game.scores[0] + game.scores[1], Object.keys(game.boxes).length);
  }
});
