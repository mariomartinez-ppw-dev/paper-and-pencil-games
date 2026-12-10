import assert from 'node:assert/strict';
import test from 'node:test';

import HexGame, { hydrateHexGame } from '../src/games/hex/Game.js';

const players = [
  { id: 'one', name: 'One', color: '#ff004d' },
  { id: 'two', name: 'Two', color: '#29adff' },
];

function newGame(size = 7) {
  return new HexGame(size, players, () => 0);
}

test('accepts one empty cell, alternates turns, and rejects invalid moves', () => {
  const game = newGame();
  assert.equal(game.turn, 0);
  assert.equal(game.play(0).swapAvailable, true);
  assert.deepEqual(game.moves, [{ type: 'place', cell: 0 }]);
  assert.equal(game.turn, 1);
  assert.equal(game.play(1).player, 1, 'playing an empty cell keeps the original sides');
  assert.deepEqual(game.swap, { available: false, decided: true, decision: 'keep' });
  assert.equal(game.turn, 0);
  assert.equal(game.play(1), null);
  assert.equal(game.play(-1), null);
  assert.equal(game.play(49), null);
  assert.equal(game.play(1.5), null);
});

test('finds all six neighboring directions in the middle of the board', () => {
  assert.deepEqual(
    newGame()
      .neighbors(24)
      .sort((a, b) => a - b),
    [17, 18, 23, 25, 30, 31],
  );
});

test('detects horizontal and vertical wins and reconstructs each path', () => {
  const horizontal = newGame();
  horizontal.board = [0, 0, 0, 0, 0, 0, null, ...Array(42).fill(null)];
  horizontal.firstMove = 0;
  horizontal.swap = { available: false, decided: true, decision: 'keep' };
  horizontal.turn = 0;
  assert.equal(horizontal.play(6).winner, 0);
  assert.deepEqual(horizontal.winningPath, [0, 1, 2, 3, 4, 5, 6]);

  const vertical = newGame();
  vertical.board = Array(49).fill(null);
  for (const cell of [3, 10, 17, 24, 31, 38]) vertical.board[cell] = 1;
  vertical.firstMove = 3;
  vertical.swap = { available: false, decided: true, decision: 'keep' };
  vertical.turn = 1;
  assert.equal(vertical.play(45).winner, 1);
  assert.deepEqual(vertical.winningPath, [3, 10, 17, 24, 31, 38, 45]);
});

test('does not report a win for disconnected stones', () => {
  const game = newGame();
  game.board = [0, 0, null, 0, 0, 0, 0, ...Array(42).fill(null)];
  assert.deepEqual(game.findWinningPath(0), []);
});

test('swaps by replaying the first cell and transfers its stone without changing identities', () => {
  const game = newGame();
  game.play(8);
  const identities = game.players.map((player) => player.id);

  assert.equal(game.play(8).swapped, true);
  assert.deepEqual(game.moves, [
    { type: 'place', cell: 8 },
    { type: 'swap', cell: 8 },
  ]);
  assert.equal(game.board[8], 1);
  assert.deepEqual(game.sides, ['vertical', 'horizontal']);
  assert.equal(game.turn, 0);
  assert.deepEqual(
    game.players.map((player) => player.id),
    identities,
  );
  assert.equal(game.decideSwap('keep'), false);
});

test('restores a saved swap decision and model behavior', () => {
  const original = newGame(9);
  original.play(0);
  original.decideSwap('swap');
  const restored = hydrateHexGame(JSON.parse(JSON.stringify(original)));

  assert.ok(restored instanceof HexGame);
  assert.equal(restored.size, 9);
  assert.deepEqual(restored.swap, { available: false, decided: true, decision: 'swap' });
  assert.equal(restored.board[0], 1);
  assert.notEqual(restored.play(1), null);
});

test('restart retains players and size while clearing board and swap state', () => {
  const game = newGame(9);
  game.play(4);
  game.decideSwap('keep');
  game.play(5);
  game.restart();

  assert.equal(game.size, 9);
  assert.equal(game.players, players);
  assert.ok(game.board.every((cell) => cell === null));
  assert.deepEqual(game.swap, { available: false, decided: false, decision: null });
  assert.deepEqual(game.moves, []);
});
