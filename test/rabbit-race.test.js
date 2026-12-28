import assert from 'node:assert/strict';
import test from 'node:test';
import { rabbitReplaySource, replayFrame } from '../src/game/replay.js';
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

test('the opener wins only when the last step lands on their carrot', () => {
  const adjacent = routes[0].at(-2);
  const near = nearFinish();
  const early = move(roll(near, 2), goals[0]);
  assert.equal(early.remaining, 1);
  assert.equal(endTurn(early), early);
  assert.equal(early.done, false);
  const passed = endTurn(move(early, adjacent));
  assert.equal(passed.done, false);
  assert.equal(passed.turn, 1);

  const reached = move(move(move(roll(near, 3), goals[0]), adjacent), goals[0]);
  assert.equal(reached.remaining, 0);
  assert.equal(move(reached, adjacent), reached);
  assert.equal(roll(reached, 1), reached);
  const won = endTurn(reached);
  assert.equal(won.done, true);
  assert.equal(won.winner, 0);
  assert.equal(won.turn, 0);
  assert.equal(roll(won, 1), won);
});

test('the second player wins outright and can open a rematch', () => {
  const near = nearFinish();
  const spent = play(near, [routes[0].at(-3), routes[0].at(-2)]);
  const won = play(spent, [goals[1]]);
  assert.equal(won.done, true);
  assert.equal(won.winner, 1);
  assert.equal(createMovementGame(1 - won.first).turn, 1);
});

test('saving and restoring preserves remaining steps, handover and a win', () => {
  const rolled = roll(createMovementGame(), 2);
  const moved = move(rolled, starts[0] + 1);
  const handover = move(moved, starts[0]);
  const reached = move(roll(nearFinish(), 1), goals[0]);
  for (const game of [moved, handover, reached, endTurn(reached)]) {
    assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(game))), game);
  }
  assert.equal(restoreGame({ ...rolled, actions: [...rolled.actions, { type: 'end' }] }), null);
});

test('older completed draws can still be replayed and resumed games end on exact arrival', () => {
  const legacy = { ...nearFinish(), legacyGoal: true, lastTurn: false };
  const last = play(legacy, [goals[0]]);
  const live = restoreGame(last);
  assert.equal(endTurn(live).winner, 0);

  const draw = play(last, [goals[1]]);
  const oldSave = { ...draw };
  delete oldSave.legacyGoal;
  assert.deepEqual(restoreGame(oldSave), draw);
  const source = rabbitReplaySource({ ...draw, players: [{}, {}] });
  assert.equal(replayFrame('rabbit-race', source, source.moves.length - 1).done, false);
  assert.equal(replayFrame('rabbit-race', source, source.moves.length).winner, null);
});

test('previous early wins can be replayed and an unfinished early arrival keeps its remaining steps', () => {
  const early = move(roll({ ...nearFinish(), goalRule: 'early' }, 6), goals[0]);
  const won = endTurn(early);
  delete early.goalRule;
  delete won.goalRule;

  const resumed = restoreGame(early);
  assert.equal(resumed.phase, 'move');
  assert.equal(resumed.remaining, 5);

  const restored = restoreGame(won);
  assert.equal(restored.winner, 0);
  const source = rabbitReplaySource({ ...restored, players: [{}, {}] });
  assert.equal(replayFrame('rabbit-race', source, source.moves.length).winner, 0);
});
