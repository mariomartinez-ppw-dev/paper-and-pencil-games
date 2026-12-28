import assert from 'node:assert/strict';
import test from 'node:test';

import { createGame, move, roll } from '../src/games/rabbit-race/Game.js';
import { fixedBushes, neighbors, starts, validBoard } from '../src/games/rabbit-race/board.js';
import {
  defaultDifficulty,
  difficulties,
  fitsDifficulty,
  measureBoard,
} from '../src/games/rabbit-race/difficulty.js';
import { generateBoard, generationAttempts } from '../src/games/rabbit-race/generator.js';
import { normalizeStore } from '../src/state/app-store.js';
import { exportStore, parseImport } from '../src/state/data-transfer.js';

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

for (const difficulty of difficulties) {
  test(`${difficulty} generates connected, varied boards that fit its profile`, () => {
    const layouts = new Set();
    for (let seed = 0; seed < 60; seed++) {
      const bushes = generateBoard(difficulty, seededRandom(seed));
      assert.ok(validBoard(bushes));
      assert.ok(fitsDifficulty(measureBoard(bushes), difficulty));
      assert.ok(starts.every((point) => neighbors(point, bushes).length === 2));
      layouts.add(bushes.join(','));
    }
    assert.ok(layouts.size > 45);
    assert.deepEqual(
      generateBoard(difficulty, seededRandom(25)),
      generateBoard(difficulty, seededRandom(25)),
    );
  });
}

test('generation stops after repeated rejected candidates and supplies valid backups', () => {
  for (const [difficulty, constant] of [
    ['easy', 0],
    ['medium', 0.02],
    ['hard', 0],
  ]) {
    let calls = 0;
    const bushes = generateBoard(difficulty, () => {
      calls++;
      return constant;
    });
    // Every attempt with constant random input repeats the same rejected candidate.
    assert.equal(calls % generationAttempts, 0);
    assert.ok(calls >= generationAttempts * 10);
    assert.ok(calls <= generationAttempts * 104);
    assert.ok(validBoard(bushes));
    assert.ok(fitsDifficulty(measureBoard(bushes), difficulty));
    bushes.length = 0;
    assert.ok(fitsDifficulty(measureBoard(generateBoard(difficulty, () => constant)), difficulty));
  }
});

test('match boards and settings for the next game survive export independently', () => {
  const store = normalizeStore();
  const bushes = generateBoard('hard', seededRandom(31));
  const game = createGame(0, bushes, 'hard');
  store.games.rabbitRace.options.difficulty = 'easy';
  store.games.rabbitRace.active = {
    ...move(roll(game, 3), starts[0] + 1),
    players: [
      { name: '', color: '#17648b', autoPlayer: 1 },
      { name: '', color: '#a52854', autoPlayer: 2 },
    ],
  };
  const restored = parseImport(exportStore(store));
  assert.equal(restored.games.rabbitRace.options.difficulty, 'easy');
  assert.equal(restored.games.rabbitRace.active.difficulty, 'hard');
  assert.equal(restored.games.rabbitRace.active.remaining, 2);
  assert.deepEqual(restored.games.rabbitRace.active.bushes, bushes);

  delete store.games.rabbitRace.options;
  store.games.rabbitRace.active = {
    ...createGame(),
    players: store.games.rabbitRace.active.players,
  };
  delete store.games.rabbitRace.active.difficulty;
  const legacy = parseImport(exportStore(store));
  assert.equal(legacy.games.rabbitRace.options.difficulty, defaultDifficulty);
  assert.equal(legacy.games.rabbitRace.active.difficulty, defaultDifficulty);
  assert.deepEqual(legacy.games.rabbitRace.active.bushes, fixedBushes);
});
