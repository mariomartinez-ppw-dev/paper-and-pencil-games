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

test('connects two spots with a curve and adds a degree-two spot on it', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const beforeTurn = game.turn;
  const result = game.play(0, 1);

  assert.ok(result);
  assert.equal(game.curves.length, 1);
  assert.equal(game.spot(0).degree, 1);
  assert.equal(game.spot(1).degree, 1);
  assert.equal(result.newSpot.degree, 2);
  assert.equal(game.spots.length, 3);
  assert.equal(game.turn, 1 - beforeTurn);
  assert.equal(game.curves[0].newSpotId, result.newSpot.id);
  assert.deepEqual(game.moves, [
    {
      startId: 0,
      endId: 1,
      points: game.curves[0].points,
    },
  ]);
});

test('accepts a valid freehand curve supplied by pointer input', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const result = game.play(0, 1, [
    { x: 300, y: 350 },
    { x: 390, y: 225 },
    { x: 520, y: 205 },
    { x: 630, y: 245 },
    { x: 700, y: 350 },
  ]);

  assert.ok(result);
  assert.equal(game.curves[0].points.length, 5);
  assert.ok(Math.hypot(result.newSpot.x - 300, result.newSpot.y - 350) > 100);
  assert.ok(Math.hypot(result.newSpot.x - 700, result.newSpot.y - 350) > 100);
});

test('creates deterministic compact organic paths for tap-to-tap play', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const curve = game.findPath(0, 1);
  const repeated = game.findPath(0, 1);

  assert.deepEqual(curve, repeated);
  assert.ok(curve.length > 20);
  assert.ok(curve.slice(1, -1).some((point) => Math.abs(point.y - 350) > 20));
  assert.ok(curve.every((point) => Math.abs(point.y - 350) < 60));
  assert.equal(game.validatePath(0, 1, curve).valid, true);
});

test('chooses a compact tap-to-tap path and mirrors it when endpoints are reversed', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const forward = game.findPath(0, 1);
  const backward = game.findPath(1, 0);
  const directDistance = Math.hypot(
    game.spot(1).x - game.spot(0).x,
    game.spot(1).y - game.spot(0).y,
  );
  const pathLength = forward
    .slice(1)
    .reduce(
      (sum, point, index) =>
        sum + Math.hypot(point.x - forward[index].x, point.y - forward[index].y),
      0,
    );

  assert.ok(pathLength < directDistance * 1.08);
  assert.deepEqual(backward, [...forward].reverse());
});

test('ranks all valid candidates but keeps a large detour when it is the only option', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const compact = [
    { x: 300, y: 350 },
    { x: 500, y: 390 },
    { x: 700, y: 350 },
  ];
  const detour = [
    { x: 300, y: 350 },
    { x: 300, y: 150 },
    { x: 700, y: 150 },
    { x: 700, y: 350 },
  ];

  game.candidatePaths = () => [detour, compact];
  assert.equal(game.findPath(0, 1), compact);

  game.candidatePaths = () => [detour];
  assert.equal(game.findPath(0, 1), detour);
});

test('generates ordered corridor detours in both endpoint directions', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const forward = game.candidatePaths(0, 1);
  const backward = game.candidatePaths(1, 0);
  const bottomCorridor = forward.find(
    (points) =>
      points.some((point) => point.x < 350 && point.y > 540) &&
      points.some((point) => point.x > 650 && point.y > 540),
  );

  assert.ok(bottomCorridor);
  const validation = game.validatePath(0, 1, bottomCorridor);
  assert.equal(validation.valid, true, validation.reason);
  assert.ok(
    backward.some(
      (points) => JSON.stringify(points) === JSON.stringify([...bottomCorridor].reverse()),
    ),
  );
});

test('prefers visual clearance from existing curves before a shorter cramped route', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.spots = [
    { id: 0, x: 300, y: 250, degree: 0 },
    { id: 1, x: 700, y: 250, degree: 0 },
  ];
  game.curves = [
    {
      id: 0,
      startId: 2,
      endId: 3,
      newSpotId: 4,
      player: 0,
      points: [
        { x: 200, y: 350 },
        { x: 500, y: 350 },
        { x: 800, y: 350 },
      ],
    },
  ];
  const cramped = [
    { x: 300, y: 250 },
    { x: 500, y: 320 },
    { x: 700, y: 250 },
  ];
  const spacious = [
    { x: 300, y: 250 },
    { x: 300, y: 150 },
    { x: 700, y: 150 },
    { x: 700, y: 250 },
  ];

  game.candidatePaths = () => [cramped, spacious];
  assert.equal(game.findPath(0, 1), spacious);

  game.candidatePaths = () => [cramped];
  assert.equal(game.findPath(0, 1), cramped);
});

test('keeps the new spot clear of both selected endpoint controls', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.spots = [
    { id: 0, x: 440, y: 350, degree: 0 },
    { id: 1, x: 560, y: 350, degree: 0 },
  ];
  const curve = game.findPath(0, 1);

  assert.ok(curve);
  const result = game.validatePath(0, 1, curve);
  assert.equal(result.valid, true);
  assert.ok(Math.hypot(result.newSpot.x - 440, result.newSpot.y - 350) >= 105);
  assert.ok(Math.hypot(result.newSpot.x - 560, result.newSpot.y - 350) >= 105);
});

test('creates asymmetric non-circular loops for tap-to-tap play', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const curve = game.findPath(0, 0);
  const xs = curve.map((point) => point.x);
  const ys = curve.map((point) => point.y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);

  assert.ok(curve.length > 30);
  assert.ok(Math.abs(width - height) > 15);
  assert.deepEqual(curve[0], curve.at(-1));
  assert.equal(game.validatePath(0, 0, curve).valid, true);
});

test('reports why a prepared move cannot be played without changing the game', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const before = JSON.parse(JSON.stringify(game));
  const result = game.prepareMove(0, 1, [
    { x: 300, y: 350 },
    { x: 500, y: 20 },
    { x: 700, y: 350 },
  ]);

  assert.deepEqual(result, { valid: false, reason: 'bounds' });
  assert.deepEqual(JSON.parse(JSON.stringify(game)), before);
});

test('rejects a freehand path that touches or retraces itself', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const result = game.validatePath(0, 1, [
    { x: 300, y: 350 },
    { x: 500, y: 250 },
    { x: 400, y: 250 },
    { x: 500, y: 250 },
    { x: 700, y: 350 },
  ]);

  assert.deepEqual(result, { valid: false, reason: 'crossing' });
});

test('connects a spot to itself only when it has two free connections', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const result = game.play(0, 0);

  assert.ok(result);
  assert.equal(game.spot(0).degree, 2);
  assert.equal(result.newSpot.degree, 2);
  assert.equal(game.play(0, 0), null);
});

test('rejects curves that cross a line or pass through another spot', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.spots = [
    { id: 0, x: 200, y: 350, degree: 1 },
    { id: 1, x: 800, y: 350, degree: 1 },
    { id: 2, x: 500, y: 150, degree: 0 },
    { id: 3, x: 500, y: 550, degree: 0 },
    { id: 4, x: 500, y: 350, degree: 2 },
  ];
  game.curves = [
    {
      id: 0,
      startId: 0,
      endId: 1,
      newSpotId: 4,
      player: 0,
      points: [
        { x: 200, y: 350 },
        { x: 500, y: 350 },
        { x: 800, y: 350 },
      ],
    },
  ];

  const crossing = game.validatePath(2, 3, [
    { x: 500, y: 150 },
    { x: 500, y: 350 },
    { x: 500, y: 550 },
  ]);
  assert.equal(crossing.valid, false);
  assert.ok(['spot', 'crossing'].includes(crossing.reason));

  game.curves = [];
  const throughSpot = game.validatePath(0, 1, [
    { x: 200, y: 350 },
    { x: 500, y: 350 },
    { x: 800, y: 350 },
  ]);
  assert.deepEqual(throughSpot, { valid: false, reason: 'spot' });
});

test('allows a curve to leave an existing line at its endpoint join zone', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.spots = [
    { id: 0, x: 200, y: 350, degree: 1 },
    { id: 1, x: 800, y: 350, degree: 1 },
    { id: 2, x: 500, y: 350, degree: 2 },
    { id: 3, x: 500, y: 80, degree: 0 },
  ];
  game.curves = [
    {
      id: 0,
      startId: 0,
      endId: 1,
      newSpotId: 2,
      player: 0,
      points: [
        { x: 200, y: 350 },
        { x: 500, y: 350 },
        { x: 800, y: 350 },
      ],
    },
  ];

  const result = game.validatePath(2, 3, [
    { x: 500, y: 350 },
    { x: 500, y: 300 },
    { x: 500, y: 180 },
    { x: 500, y: 80 },
  ]);

  assert.equal(result.valid, true);
});

test('rejects escaping from inside a loop through its boundary', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.spots = [
    { id: 0, x: 500, y: 350, degree: 2 },
    { id: 1, x: 800, y: 350, degree: 0 },
  ];
  game.curves = [
    {
      id: 0,
      startId: 2,
      endId: 2,
      newSpotId: 3,
      player: 0,
      points: [
        { x: 400, y: 350 },
        { x: 500, y: 250 },
        { x: 600, y: 350 },
        { x: 500, y: 450 },
        { x: 400, y: 350 },
      ],
    },
  ];

  assert.deepEqual(game.prepareMove(0, 1), {
    valid: false,
    reason: 'no-path',
  });
});

test('rejects retracing an incident curve outside the actual endpoint', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.spots = [
    { id: 0, x: 500, y: 350, degree: 1 },
    { id: 1, x: 500, y: 80, degree: 0 },
  ];
  game.curves = [
    {
      id: 0,
      startId: 0,
      endId: 2,
      newSpotId: 3,
      player: 0,
      points: [
        { x: 500, y: 350 },
        { x: 700, y: 350 },
      ],
    },
  ];
  const result = game.validatePath(0, 1, [
    { x: 500, y: 350 },
    { x: 600, y: 350 },
    { x: 600, y: 180 },
    { x: 500, y: 80 },
  ]);

  assert.deepEqual(result, { valid: false, reason: 'crossing' });
});

test('persists completed geometry, restores behavior, and restarts cleanly', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.hasLegalMove = () => false;
  const result = game.play(0, 1);
  assert.equal(result.done, true);
  assert.equal(game.winner, result.player);

  const hydrated = hydrateSproutsGame(JSON.parse(JSON.stringify(game)));
  assert.ok(hydrated);
  assert.equal(hydrated.done, true);
  assert.equal(hydrated.curves.length, 1);
  assert.equal(typeof hydrated.findPath, 'function');

  hydrated.restart();
  assert.equal(hydrated.done, false);
  assert.equal(hydrated.winner, null);
  assert.equal(hydrated.curves.length, 0);
  assert.deepEqual(hydrated.moves, []);
  assert.equal(hydrated.spots.length, 2);
  assert.ok(hydrated.spots.every((spot) => spot.degree === 0));
});
