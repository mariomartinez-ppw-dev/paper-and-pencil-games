import assert from 'node:assert/strict';
import test from 'node:test';

import {
  backToChoice,
  bushAllowance,
  bushPlacement,
  chooseAction,
  confirmBush,
  createGame,
  endTurn,
  move,
  previewBush,
  restoreGame,
  roll,
} from '../src/games/rabbit-race/Game.js';
import {
  distancesFrom,
  fixedBushes,
  goals,
  starts,
  validBoard,
} from '../src/games/rabbit-race/board.js';
import { generateBoard } from '../src/games/rabbit-race/generator.js';

const hard = generateBoard('hard', () => 0);
const choice = (game = createGame()) => roll(game, 1);
const select = (game, point) => previewBush(chooseAction(choice(game), 'bush'), point);

test('a one offers a single choice and Back returns to the same roll without spending a bush', () => {
  const game = choice();
  assert.equal(game.phase, 'choose');
  assert.equal(move(game, 97), game);
  assert.equal(roll(game, 6), game);
  const preview = previewBush(chooseAction(game, 'bush'), 97);
  assert.equal(preview.preview, 97);
  assert.equal(preview.bushes.includes(97), false);
  const back = backToChoice(preview);
  assert.equal(back.phase, 'choose');
  assert.equal(back.remaining, 1);
  assert.equal(back.preview, null);
  assert.equal(back.bushesLeft[0], bushAllowance);
  assert.equal(move(chooseAction(back, 'move'), 97).phase, 'handover');
});

test('occupied points, blocked targets and isolated empty regions cannot be planted', () => {
  const game = createGame(0, hard, 'hard');
  const drawing = chooseAction(choice(game), 'bush');
  for (const point of [...starts, ...goals, hard[0]]) {
    assert.equal(bushPlacement(drawing, point), 'occupied');
    assert.equal(previewBush(drawing, point).preview, null);
  }
  assert.equal(distancesFrom(starts[0], [...hard, 11]).has(goals[0]), false);
  assert.equal(distancesFrom(starts[0], [...hard, 9]).has(goals[0]), true);
  for (const point of [11, 9]) {
    const preview = previewBush(drawing, point);
    assert.equal(preview.bushNotice, 'blocked');
    assert.equal(preview.preview, null);
    assert.equal(confirmBush(preview), preview);
    const stale = confirmBush({ ...drawing, preview: point });
    assert.equal(stale.bushNotice, 'blocked');
    assert.equal(stale.bushesLeft[0], bushAllowance);
  }
});

test('planting spends the entire turn and only the active player’s reserve', () => {
  const game = createGame();
  const first = confirmBush(select(game, 97));
  assert.deepEqual(first.positions, starts);
  assert.deepEqual(first.bushesLeft, [1, 2]);
  assert.equal(first.bushOwners[97], 0);
  assert.equal(first.remaining, 0);
  assert.equal(first.phase, 'handover');
  assert.equal(validBoard(first.bushes), false, 'adding a bush can narrow an exit to one neighbor');
  assert.equal(restoreGame(JSON.parse(JSON.stringify(first))).phase, 'handover');

  const opponent = endTurn(first);
  const opponentMoved = endTurn(move(roll(opponent, 2), 6));
  const stayed = endTurn(move(opponentMoved, 7));
  const second = confirmBush(select(stayed, 24));
  assert.deepEqual(second.bushesLeft, [0, 2]);
  const other = endTurn(second);
  const theirStep = endTurn(move(chooseAction(choice(other), 'move'), 6));
  assert.equal(choice(theirStep).phase, 'move');
  assert.equal(choice(createGame(0, fixedBushes, undefined, false)).phase, 'move');
});

test('restore replays confirmed placements and retains an unconfirmed preview', () => {
  const first = endTurn(confirmBush(select(createGame(), 97)));
  const preview = select(first, 6);
  assert.equal(preview.preview, 6);
  assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(preview))), preview);
  const illegal = {
    ...first,
    actions: [
      ...first.actions,
      { type: 'roll', value: 1 },
      { type: 'choose', action: 'bush' },
      { type: 'bush', point: starts[0] },
    ],
  };
  assert.equal(restoreGame(illegal), null);
});

test('a saved match from before bush drawing can continue its one-step turn', () => {
  const legacy = roll(createGame(0, fixedBushes, undefined, false), 1);
  delete legacy.initialBushes;
  delete legacy.drawBushes;
  const restored = restoreGame(legacy);
  assert.equal(restored.drawBushes, false);
  assert.equal(restored.phase, 'move');
  assert.equal(move(restored, 97).phase, 'handover');
});

test('older results preserve a last turn spent on a bush', () => {
  let game = { ...createGame(), legacyGoal: true, lastTurn: false };
  const path = [88, 80, 72, 64, 56, 48, 40, 32, 24, 16, 8, 0, 1, 2, 3, 4, 5, 6];
  for (let index = 0; index < path.length; index += 6) {
    game = roll(game, 6);
    for (const point of path.slice(index, index + 6)) game = move(game, point);
    game = endTurn(game);
    game = endTurn(move(move(roll(game, 2), 15), 7));
  }
  const last = endTurn(move(chooseAction(choice(game), 'move'), 7));
  const result = endTurn(confirmBush(select(last, 24)));
  assert.equal(result.done, true);
  assert.equal(result.winner, 0);
  assert.deepEqual(restoreGame(result), result);
});
