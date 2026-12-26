import assert from 'node:assert/strict';
import test from 'node:test';

import { replayFrame } from '../src/game/replay.js';
import { createGame, landingRow, playMove, restoreGame } from '../src/games/four-in-a-row/Game.js';
import { normalizeStore } from '../src/state/app-store.js';
import { exportStore, parseImport } from '../src/state/data-transfer.js';

const players = [
  { id: 'ana', name: 'Ana', color: '#FFEC27' },
  { id: 'luis', name: 'Luis', color: '#1D2B53' },
];

const play = (moves, first = 0) => {
  let game = { ...createGame(first), players };
  for (const column of moves) {
    assert.equal(game.done, false, 'game ended before the final move');
    game = playMove(game, Number(column));
    assert.ok(game);
  }
  return game;
};

for (const [direction, moves, line] of [
  ['horizontal', '150431662', [35, 36, 37, 38]],
  ['vertical', '60261146205050', [14, 21, 28, 35]],
  ['diagonal down right', '0601132150333004466412', [14, 22, 30, 38]],
  ['diagonal down left', '5065266661440513', [20, 26, 32, 38]],
  ['five marks bridged by the last drop', '061635452', [35, 36, 37, 38]],
]) {
  test(`finds a win through the last mark in ${direction}`, () => {
    const game = play(moves);
    assert.equal(game.done, true);
    assert.equal(game.winner, (moves.length - 1) % 2);
    assert.deepEqual(game.winningLine, line);
    const finalColumn = Number(moves.at(-1));
    const previous = play(moves.slice(0, -1));
    assert.ok(line.includes(landingRow(previous, finalColumn) * 7 + finalColumn));
    assert.equal(playMove(game, 0), null);
  });
}

test('fills from the bottom and ignores full columns and invalid moves', () => {
  const game = play('666666', 1);
  assert.deepEqual(
    game.board.filter((_, cell) => cell % 7 === 6),
    [0, 1, 0, 1, 0, 1],
  );
  assert.equal(game.turn, 1);
  for (const invalid of [6, -1, 7, 2.5, '2']) assert.equal(playMove(game, invalid), null);
  assert.equal(game.moves.length, 6);
  assert.equal(landingRow(game, 5), 5);
});

test('distinguishes a draw from a win with the 42nd mark', () => {
  const draw = play('152256565312264365266500333304211100041444');
  const win = play('453651412501235060246211203315260530346464');
  assert.equal(draw.moves.length, 42);
  assert.equal(win.moves.length, 42);
  assert.equal(draw.done, true);
  assert.equal(draw.winner, null);
  assert.equal(win.done, true);
  assert.equal(win.winner, 1);
});

test('restores a released move from its log and replays the completed match', () => {
  const active = play('662264', 1);
  const completed = play('150431662');
  const store = normalizeStore({ players, games: { fourInARow: { active, completed } } });
  const restored = parseImport(exportStore(store));
  assert.deepEqual(restored.games.fourInARow.active, active);
  const source = restored.games.fourInARow.completed;
  assert.deepEqual(replayFrame('four-in-a-row', source, 8), {
    ...play('15043166'),
    replaying: true,
  });
  assert.deepEqual(replayFrame('four-in-a-row', source, 9), { ...completed, replaying: true });
  const invalidMove = { first: 0, moves: Array.from({ length: 7 }, () => ({ column: 2 })) };
  assert.equal(restoreGame(invalidMove), null);
  assert.equal(restoreGame({ ...source, moves: [...source.moves, { column: 4 }] }), null);
  store.games.fourInARow.active = { ...active, ...invalidMove };
  assert.equal(parseImport(exportStore(store)), null);
});
