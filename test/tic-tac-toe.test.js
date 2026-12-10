import assert from 'node:assert/strict';
import test from 'node:test';

import TicTacToeGame, {
  hydrateTicTacToeGame,
  winningLines,
} from '../src/games/tic-tac-toe/Game.js';

const players = [
  { id: 'one', name: 'One', color: '#ff004d' },
  { id: 'two', name: 'Two', color: '#29adff' },
];

function newGame() {
  return new TicTacToeGame(players, () => 0);
}

test('assigns X with the supplied random value and lets X start', () => {
  const first = new TicTacToeGame(players, () => 0);
  const second = new TicTacToeGame(players, () => 0.9);

  assert.equal(first.xPlayer, 0);
  assert.equal(first.turn, 0);
  assert.equal(second.xPlayer, 1);
  assert.equal(second.turn, 1);
});

test('alternates valid moves and rejects invalid or occupied cells', () => {
  const game = newGame();

  assert.deepEqual(game.play(0), {
    player: 0,
    winner: null,
    winningLine: null,
    draw: false,
    done: false,
  });
  assert.equal(game.turn, 1);
  assert.deepEqual(game.moves, [{ cell: 0 }]);
  assert.equal(game.play(0), null);
  assert.equal(game.play(-1), null);
  assert.equal(game.play(9), null);
  assert.equal(game.play(1.5), null);
});

test('detects every winning line and rejects moves after a win', () => {
  for (const line of winningLines) {
    const game = newGame();
    game.board[line[0]] = 0;
    game.board[line[1]] = 0;
    game.turn = 0;

    const result = game.play(line[2]);

    assert.equal(result.winner, 0);
    assert.deepEqual(game.winningLine, line);
    assert.equal(game.done, true);
    assert.equal(game.play(game.board.findIndex((cell) => cell === null)), null);
  }
});

test('ends in a draw when the ninth move creates no line', () => {
  const game = newGame();
  game.board = [0, 1, 0, 0, 1, 1, 1, 0, null];
  game.turn = 0;

  const result = game.play(8);

  assert.equal(result.draw, true);
  assert.equal(game.winner, null);
  assert.equal(game.winningLine, null);
  assert.equal(game.done, true);
});

test('hydrates a saved game with model behavior intact', () => {
  const value = { ...newGame(), board: [0, null, null, null, null, null, null, null, null] };
  const game = hydrateTicTacToeGame(value);

  assert.ok(game instanceof TicTacToeGame);
  assert.equal(game.board[0], 0);
  assert.notEqual(game.play(1), null);
});
