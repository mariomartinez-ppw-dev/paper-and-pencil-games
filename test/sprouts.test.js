import assert from 'node:assert/strict';
import test from 'node:test';

import SproutsGame, { createInitialSpots, hydrateSproutsGame } from '../src/games/sprouts/Game.js';

const players = [
  { id: 'one', name: 'One', color: '#FF004D' },
  { id: 'two', name: 'Two', color: '#29ADFF' },
];

test('creates only supported starting spot counts inside safe separated zones', () => {
  for (const count of [2, 3]) {
    const spots = createInitialSpots(count, () => 0);
    assert.equal(spots.length, count);
    for (const spot of spots) {
      assert.ok(spot.x >= 150 && spot.x <= 850);
      assert.ok(spot.y >= 140 && spot.y <= 560);
      assert.equal(spot.degree, 0);
    }
    for (let first = 0; first < spots.length; first += 1) {
      for (let second = first + 1; second < spots.length; second += 1) {
        const distance = Math.hypot(
          spots[first].x - spots[second].x,
          spots[first].y - spots[second].y,
        );
        assert.ok(distance > 200);
      }
    }
  }
  assert.throws(() => createInitialSpots(4), /Unsupported Sprouts spot count/);
});

test('randomizes spots once and hydrates the saved positions unchanged', () => {
  const values = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
  const game = new SproutsGame(3, players, () => values.shift() ?? 0.5);
  const saved = JSON.parse(JSON.stringify(game));
  const hydrated = hydrateSproutsGame(saved);

  assert.deepEqual(hydrated.spots, saved.spots);
  assert.deepEqual(hydrated.players, players);
  assert.equal(hydrated.turn, saved.turn);
  assert.deepEqual(hydrated.curves, []);
});

test('rejects malformed saved boards', () => {
  assert.equal(hydrateSproutsGame(null), null);
  assert.equal(hydrateSproutsGame({ spotCount: 4, players, spots: [] }), null);
  assert.equal(
    hydrateSproutsGame({
      spotCount: 2,
      players,
      spots: [
        { id: 0, x: 10, y: 10 },
        { id: 1, x: 700, y: 350 },
      ],
    }),
    null,
  );
});
