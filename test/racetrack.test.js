import assert from 'node:assert/strict';
import test from 'node:test';
import {
  crash,
  createGame,
  legalMoves,
  playMove,
  restoreGame,
  wouldCrashNextTurn,
} from '../src/games/racetrack/Game.js';
import { staysOnTrack } from '../src/games/racetrack/geometry.js';
import { notebookTrack } from '../src/games/racetrack/track.js';
import { replayFrame } from '../src/game/replay.js';
import { loadStore, normalizeStore, saveStore } from '../src/state/app-store.js';
import { exportStore, parseImport } from '../src/state/data-transfer.js';

function play(game, ...destinations) {
  for (const to of destinations) {
    assert.ok((game = playMove(game, to)), `Expected a legal move to ${to}`);
  }
  return game;
}

const crashRoute = [
  [1, 13],
  [2, 11],
  [1, 15],
  [1, 9],
  [1, 18],
  [1, 6],
  [2, 22],
  [1, 2],
];
const lapA = [
  [1, 11],
  [1, 9],
  [1, 6],
  [1, 4],
  [2, 2],
  [3, 1],
  [5, 1],
  [8, 2],
  [11, 4],
  [13, 7],
  [14, 10],
  [14, 14],
  [13, 17],
  [11, 19],
  [8, 20],
  [5, 20],
  [3, 19],
  [2, 17],
  [1, 14],
];
const lapB = [
  [2, 11],
  [2, 9],
  [2, 6],
  [3, 4],
  [5, 3],
  [8, 3],
  [11, 4],
  [13, 6],
  [14, 8],
  [14, 11],
  [13, 14],
  [12, 17],
  [12, 19],
  [11, 20],
  [9, 20],
  [6, 20],
  [4, 19],
  [3, 17],
  [2, 14],
];

function beforeFinish(lastA = lapA.at(-1), lastB = lapB.at(-1), game = createGame()) {
  const turns = lapA.slice(0, -1).flatMap((point, index) => [point, lapB[index]]);
  return play(game, ...turns, lastA, lastB);
}

test('starts at rest and varies both axes by at most one per turn', () => {
  const start = createGame();
  assert.deepEqual(
    start.cars.map(({ velocity }) => velocity),
    [
      [0, 0],
      [0, 0],
    ],
  );
  assert.equal(playMove(start, [1, 12]), null);
  const moving = play(start, [2, 11], [3, 11]);
  assert.deepEqual(moving.cars[0].velocity, [1, -1]);
  assert.ok(legalMoves(moving).some(([x, y]) => x === 3 && y === 10));
  assert.equal(playMove(moving, [2, 8]), null);
  assert.deepEqual(play(moving, [2, 11]).cars[0].velocity, [0, 0]);
});

test('rejects an outside point, an edge endpoint and segments through or tangent to the island', () => {
  assert.equal(staysOnTrack(notebookTrack, [1, 5], [-1, 5]), false);
  assert.equal(staysOnTrack(notebookTrack, [1, 5], [0, 5]), false);
  assert.equal(staysOnTrack(notebookTrack, [3, 6], [12, 6]), false);
  assert.equal(staysOnTrack(notebookTrack, [3, 7], [5, 3]), false);
  assert.equal(staysOnTrack(notebookTrack, [3, 6], [2, 2]), true);
});

test('can pass through the opposing car but cannot end on its position', () => {
  const game = play(createGame(), [2, 11], [3, 11], [2, 9], [3, 9]);
  assert.equal(game.turn, 0);
  const rivalTurn = play(game, [3, 8]);
  assert.deepEqual(rivalTurn.cars[0].position, [3, 8]);
  assert.equal(playMove(rivalTurn, [3, 8]), null);
  assert.deepEqual(play(rivalTurn, [3, 7]).cars[1].position, [3, 7]);
});

test('a crash loses the turn without moving and resets velocity', () => {
  const game = play(createGame(), ...crashRoute);
  assert.deepEqual(legalMoves(game), []);
  assert.equal(crash(createGame()), null);
  const recovered = crash(game);
  assert.equal(recovered.turn, 1);
  assert.deepEqual(recovered.cars[0].position, [2, 22]);
  assert.deepEqual(recovered.cars[0].velocity, [0, 0]);
  assert.equal(recovered.moves.at(-1).to, null);
  assert.deepEqual(restoreGame(recovered), recovered);
});

test('backing over the line and crossing it forward again cannot complete a lap', () => {
  const negative = play(createGame(), [1, 13]);
  assert.equal(negative.cars[0].laps, -1);
  const returned = play(negative, [3, 11], [1, 13], [3, 10], [1, 12], [3, 9], [1, 11]);
  assert.equal(returned.cars[0].laps, 0);
  assert.equal(returned.cars[0].finish, null);
  assert.equal(returned.done, false);
});

test('one legal lap by the starter grants a last turn, then beats a rival still on track', () => {
  const lead = play(beforeFinish(undefined, [2, 15]), [1, 10]);
  assert.equal(lead.cars[0].finish, 2);
  assert.equal(lead.turn, 1);
  assert.equal(lead.done, false);
  const finished = play(lead, [2, 14]);
  assert.equal(finished.done, true);
  assert.equal(finished.winner, 0);
  assert.deepEqual(legalMoves(finished), []);
});

test('the other player wins immediately if they complete a lap first', () => {
  const finished = play(beforeFinish([1, 15]), [1, 14], [2, 10]);
  assert.equal(finished.done, true);
  assert.equal(finished.winner, 1);
});

test('the other player can win by traveling farther past the line on the last turn', () => {
  const finished = play(beforeFinish(), [1, 11], [2, 10]);
  assert.equal(finished.done, true);
  assert.equal(finished.winner, 1);
});

test('equal distances draw, including after export, import and replay', () => {
  const players = [
    { id: 'ana', name: 'Ana', color: '#008551' },
    { id: 'leo', name: 'Leo', color: '#e9b800' },
  ];
  const game = { ...play(beforeFinish(), [1, 10], [2, 10]), players };
  assert.equal(game.done, true);
  assert.equal(game.winner, null);
  const store = normalizeStore({
    players,
    games: {
      racetrack: {
        last: players,
        completed: game,
        history: [{ players, winnerId: null, date: '2026-12-24T00:00:00Z' }],
      },
    },
  });
  const imported = parseImport(exportStore(store));
  assert.deepEqual(imported.games.racetrack.completed, game);
  assert.equal(imported.games.racetrack.history[0].winnerId, null);
  assert.equal(replayFrame('racetrack', game, game.moves.length - 1).done, false);
  assert.equal(replayFrame('racetrack', game, game.moves.length).done, true);
});

test('predicts a crash only for destinations with no follow-up on the track', () => {
  const game = play(createGame(), ...crashRoute.slice(0, 6));
  assert.ok(legalMoves(game).some(([x, y]) => x === 2 && y === 22));
  assert.equal(wouldCrashNextTurn(game, [2, 22]), true);
  assert.equal(wouldCrashNextTurn(game, [1, 20]), false);
});

test('predicts from the track even if the rival occupies the only follow-up point', () => {
  const game = createGame();
  game.cars[0] = { ...game.cars[0], position: [1, 3], velocity: [1, 0] };
  game.cars[1] = { ...game.cars[1], position: [4, 4] };
  const destination = [3, 4];
  const next = play(game, destination);
  assert.deepEqual(legalMoves({ ...next, turn: 0 }), []);
  assert.equal(wouldCrashNextTurn(game, destination), false);
});

test('suppresses a crash forecast when the move completes the lap', () => {
  const game = createGame();
  const car = { ...game.cars[0], position: [1, 13], velocity: [0, -7] };
  const destination = [1, 5];
  const crossing = (laps) => ({ ...game, cars: [{ ...car, laps }, game.cars[1]] });
  const finished = play(crossing(0), destination);
  assert.equal(finished.cars[0].finish, 7);
  assert.equal(finished.done, false);
  assert.equal(wouldCrashNextTurn(crossing(0), destination), false);
  assert.equal(wouldCrashNextTurn(crossing(-1), destination), true);
});

const trackPlayers = [
  { id: 'ana', name: 'Ana', color: '#008551' },
  { id: 'leo', name: 'Leo', color: '#e9b800' },
];

function testTrack() {
  const track = structuredClone(notebookTrack);
  track.id = 'saved-example';
  track.seed = 1729;
  // Deliberately use a version for which there is no generator in the app.
  track.generatorVersion = 90;
  track.outer[1] = [12.5, 0];
  return track;
}

function racetrackStore(matches) {
  const store = normalizeStore({ players: trackPlayers });
  store.games.racetrack = { history: [], last: trackPlayers, ...matches };
  return store;
}

test('old active and completed matches load, import and replay on the original notebook', () => {
  const active = { ...play(createGame(), [1, 11]), players: trackPlayers };
  const completed = { ...play(beforeFinish(), [1, 10], [2, 10]), players: trackPlayers };
  const legacyActive = { ...active };
  const legacyCompleted = { ...completed };
  delete legacyActive.track;
  delete legacyCompleted.track;

  const original = racetrackStore({ active: legacyActive, completed: legacyCompleted });
  const restored = loadStore(new MemoryStorage(original)).games.racetrack;
  assert.deepEqual(restored.active, active);
  assert.deepEqual(restored.completed, completed);
  assert.deepEqual(restored.active.track, notebookTrack);
  assert.equal(restored.active.trackId, 'notebook');

  const imported = parseImport(exportStore(original)).games.racetrack;
  assert.deepEqual(imported, restored);
  assert.deepEqual(replayFrame('racetrack', legacyCompleted, 0).track, notebookTrack);
});

test('new games save the fixed geometry and mark its generator metadata as inapplicable', () => {
  const active = { ...createGame(1), players: trackPlayers };
  const storage = new MemoryStorage();
  saveStore(racetrackStore({ active }), storage);
  const restored = loadStore(storage).games.racetrack.active;
  assert.deepEqual(restored, active);
  assert.deepEqual(restored.track, notebookTrack);
  assert.equal(restored.track.seed, null);
  assert.equal(restored.track.generatorVersion, null);
});

test('load, import, remake and replay use each match snapshot even if another match shares its ID', () => {
  const openingTrack = testTrack();
  openingTrack.finish.forward = [0, 1];
  openingTrack.seed = 747;
  const active = { ...play(createGame(0, openingTrack), [1, 13]), players: trackPlayers };
  const completedTrack = testTrack();
  const completed = {
    ...play(beforeFinish(undefined, undefined, createGame(0, completedTrack)), [1, 10], [2, 10]),
    players: trackPlayers,
  };
  const storage = new MemoryStorage();
  saveStore(racetrackStore({ active, completed }), storage);

  const restored = loadStore(storage).games.racetrack;
  assert.deepEqual(restored.active, active);
  assert.deepEqual(restored.completed, completed);
  assert.deepEqual(createGame(active.first, restored.active.track).track, openingTrack);
  assert.deepEqual(createGame(1 - completed.first, restored.completed.track).track, completedTrack);
  const imported = parseImport(exportStore(racetrackStore({ active, completed }))).games.racetrack;
  assert.deepEqual(imported, restored);
  for (const step of [0, 9, completed.moves.length]) {
    assert.deepEqual(replayFrame('racetrack', imported.completed, step).track, completedTrack);
  }

  openingTrack.outer[1][0] = 12;
  assert.deepEqual(active.track.outer[1], [12.5, 0]);
  assert.deepEqual(completed.track.finish.forward, [0, -1]);
});

test('rejects damaged geometry at load, import and replay instead of substituting notebook', () => {
  const completed = {
    ...play(beforeFinish(undefined, undefined, createGame(0, testTrack())), [1, 10], [2, 10]),
    players: trackPlayers,
  };
  const invalidTracks = [
    ['absent snapshot for an unknown ID', undefined],
    ['explicitly null snapshot', null],
    ['inconsistent ID', { ...testTrack(), id: 'other-track' }],
    ['invalid seed', { ...testTrack(), seed: -1 }],
    ['invalid version', { ...testTrack(), generatorVersion: null }],
    ['oversized board', { ...testTrack(), size: [16, 23] }],
    [
      'nonfinite point',
      {
        ...testTrack(),
        outer: [
          [0, 0],
          [Infinity, 0],
          [0, 8],
        ],
      },
    ],
    [
      'self-intersecting boundary',
      {
        ...testTrack(),
        outer: [
          [0, 0],
          [15, 23],
          [15, 0],
          [0, 23],
        ],
      },
    ],
    [
      'overlapping consecutive edges',
      {
        ...testTrack(),
        outer: [
          [0, 0],
          [9, 0],
          [4, 0],
          [15, 0],
          [15, 23],
          [0, 23],
        ],
      },
    ],
    [
      'island touches the outside wall',
      {
        ...testTrack(),
        inner: [
          [3, 0],
          [6, 6],
          [3, 6],
        ],
      },
    ],
    [
      'duplicate starts',
      {
        ...testTrack(),
        starts: [
          [1, 12],
          [1, 12],
        ],
      },
    ],
    [
      'start outside the gate',
      {
        ...testTrack(),
        starts: [
          [1, 11],
          [3, 12],
        ],
      },
    ],
    [
      'fractional start',
      {
        ...testTrack(),
        starts: [
          [1.5, 12],
          [3, 12],
        ],
      },
    ],
    [
      'gate stops in the lane',
      {
        ...testTrack(),
        finish: {
          line: [
            [0, 12],
            [3.5, 12],
          ],
          forward: [0, -1],
        },
      },
    ],
    [
      'gate cuts through the island',
      {
        ...testTrack(),
        finish: {
          line: [
            [0, 12],
            [9, 12],
          ],
          forward: [0, -1],
        },
      },
    ],
    [
      'direction tangent to the gate',
      { ...testTrack(), finish: { ...testTrack().finish, forward: [1, 0] } },
    ],
  ];
  for (const [problem, track] of invalidTracks) {
    const damaged = { ...completed, track };
    if (track === undefined) delete damaged.track;
    const store = racetrackStore({ completed: damaged });
    assert.equal(loadStore(new MemoryStorage(store)).games.racetrack.completed, null, problem);
    assert.equal(parseImport(exportStore(store)), null, problem);
    assert.equal(replayFrame('racetrack', damaged, 0), null, problem);
  }
});

test('rejects changes to notebook or illegal moves on an otherwise valid saved track', () => {
  const legacy = { ...createGame(), players: trackPlayers };
  legacy.track.outer[1][0] -= 1;
  assert.equal(restoreGame(legacy), null);
  assert.equal(notebookTrack.outer[1][0], 13);

  const active = { ...createGame(0, testTrack()), players: trackPlayers };
  active.moves.push({ player: 0, from: [1, 12], to: [0, 12] });
  const original = racetrackStore({ active });
  assert.equal(loadStore(new MemoryStorage(original)).games.racetrack.active, null);
  assert.equal(parseImport(exportStore(original)), null);
});

class MemoryStorage {
  constructor(store) {
    this.data = store === undefined ? null : JSON.stringify(store);
  }

  getItem() {
    return this.data;
  }

  setItem(_key, data) {
    this.data = data;
  }
}
