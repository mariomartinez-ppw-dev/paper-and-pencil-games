import assert from 'node:assert/strict';
import test from 'node:test';
import {
  availableMoves,
  createGame,
  endTurn,
  move,
  restoreGame,
  roll,
} from '../src/games/rabbit-race/Game.js';
import {
  fixedBushes,
  goals,
  neighbors,
  starts,
  validBoard,
} from '../src/games/rabbit-race/board.js';

function route(from, goal) {
  const points = [[from]];
  const seen = new Set([from]);
  for (const path of points) {
    if (path.at(-1) === goal) return path.slice(1);
    for (const point of neighbors(path.at(-1), fixedBushes)) {
      if (seen.has(point)) continue;
      seen.add(point);
      points.push([...path, point]);
    }
  }
  throw new Error('Expected a route to the carrot');
}

const routes = starts.map((start, index) => route(start, goals[index]));

const createMovementGame = (first = 0) => createGame(first, fixedBushes, undefined, false);

function play(game, points) {
  let next = roll(game, points.length);
  for (const point of points) {
    assert.ok(availableMoves(next).includes(point));
    next = move(next, point);
  }
  return endTurn(next);
}

function nearFinish() {
  let game = createMovementGame();
  const advance = routes[0].length - 1;
  for (let index = 0; index < advance; index += 6) {
    game = play(game, routes[0].slice(index, Math.min(index + 6, advance)));
    game = play(game, routes[1].slice(index, Math.min(index + 6, advance)));
  }
  return game;
}

test('the fixed board connects every free point and preserves both exits at the corners', () => {
  assert.equal(validBoard(fixedBushes), true);
  assert.equal(validBoard([...fixedBushes, starts[0] + 1]), false);
  assert.equal(validBoard([...fixedBushes, 1, 8]), false);
});

test('a roll grants exactly that many legal steps and can only happen once', () => {
  const ready = createMovementGame();
  assert.equal(roll(ready, 0), ready);
  assert.equal(roll(ready, 7), ready);
  assert.equal(move(ready, starts[0] + 1), ready);
  const rolled = roll(ready, 2);
  assert.equal(roll(rolled, 6), rolled);
  assert.equal(endTurn(rolled), rolled);
  assert.equal(move(rolled, starts[0] - 7), rolled);
  const moved = move(rolled, starts[0] + 1);
  assert.equal(moved.remaining, 1);
  const handover = move(moved, starts[0]);
  assert.equal(handover.remaining, 0);
  assert.equal(move(handover, starts[0] + 1), handover);
  assert.equal(endTurn(handover).turn, 1);
});

test('rabbits can retrace paths, share vertices and leave a carrot reached early', () => {
  const game = nearFinish();
  assert.equal(game.positions[0], routes[0].at(-2));
  const rolled = roll(game, 2);
  const passed = move(rolled, goals[0]);
  assert.equal(passed.remaining, 1);
  assert.equal(passed.done, false);
  const next = endTurn(move(passed, routes[0].at(-2)));
  assert.equal(next.lastTurn, false);
  assert.equal(next.turn, 1);

  let shared = createMovementGame();
  const pathToOpponent = routes[0];
  for (let index = 0; index < pathToOpponent.length; index += 6) {
    shared = play(shared, pathToOpponent.slice(index, index + 6));
    if (shared.lastTurn) break;
    const adjacent = availableMoves(roll(shared, 2))[0];
    shared = play(shared, [adjacent, starts[1]]);
  }
  assert.deepEqual(shared.positions, [starts[1], starts[1]]);
});

test('the opener reaching the carrot grants one final turn and a chance to tie', () => {
  const last = play(nearFinish(), [goals[0]]);
  assert.equal(last.done, false);
  assert.equal(last.lastTurn, true);
  assert.equal(last.turn, 1);

  const tied = play(last, [goals[1]]);
  assert.equal(tied.done, true);
  assert.equal(tied.winner, null);

  const lost = play(last, [goals[1], routes[1].at(-2)]);
  assert.equal(lost.done, true);
  assert.equal(lost.winner, 0);
});

test('the second player wins outright and can open a rematch', () => {
  const near = nearFinish();
  const spent = play(near, [goals[0], routes[0].at(-2)]);
  const won = play(spent, [goals[1]]);
  assert.equal(won.done, true);
  assert.equal(won.winner, 1);
  assert.equal(createMovementGame(1 - won.first).turn, 1);
});

test('saving and restoring preserves remaining steps, handover and last-turn state', () => {
  const rolled = roll(createMovementGame(), 2);
  const moved = move(rolled, starts[0] + 1);
  const handover = move(moved, starts[0]);
  const last = play(nearFinish(), [goals[0]]);
  const tied = play(last, [goals[1]]);
  for (const game of [moved, handover, last, tied]) {
    assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(game))), game);
  }
  assert.equal(restoreGame({ ...rolled, actions: [...rolled.actions, { type: 'end' }] }), null);
});
