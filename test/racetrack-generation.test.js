import assert from 'node:assert/strict';
import test from 'node:test';
import {
  crash,
  createGame,
  legalMoves,
  playMove,
  restoreGame,
} from '../src/games/racetrack/Game.js';
import {
  generateTrack,
  reserves,
  trackLimits,
} from '../src/games/racetrack/generation/generate.js';
import {
  fitsMessages,
  maskDistance,
  narrowShare,
  technicalFeatures,
} from '../src/games/racetrack/generation/metrics.js';
import { minimumLapTurns, trackGrid } from '../src/games/racetrack/generation/solver.js';
import { buildCandidate, generatorVersion } from '../src/games/racetrack/generation/templates.js';
import { copyValidTrack, notebookTrack, trackForStarter } from '../src/games/racetrack/track.js';

test('the seed and version reproduce the eight sections, track and direction', () => {
  const candidates = Array.from({ length: 8 }, (_, seed) => buildCandidate(seed));
  for (const [seed, candidate] of candidates.entries()) {
    assert.deepEqual(buildCandidate(seed, generatorVersion), candidate);
    assert.equal(candidate.variants.length, 8);
    assert.ok(copyValidTrack(candidate.track));
    assert.ok(fitsMessages(candidate.track));
  }
  assert.equal(new Set(candidates.map(({ track }) => track.finish.forward[1])).size, 2);
  assert.equal(
    new Set(candidates.map(({ track }) => JSON.stringify(track.outer))).size,
    candidates.length,
  );
  assert.throws(() => buildCandidate(0, generatorVersion + 1), RangeError);
});

test('the second player gets the quicker start for either turn order', () => {
  const requestSeed = 554734691;
  const { track } = buildCandidate(requestSeed);
  assert.deepEqual(minimumLapTurns(track), [19, 20]);
  assert.equal(copyValidTrack({ ...track, startTurns: [19, 23] }), null);
  assert.deepEqual(trackForStarter(notebookTrack, 1), notebookTrack);

  for (const first of [0, 1]) {
    const options = { requestSeed, first };
    const result = generateTrack(options);
    assert.deepEqual(generateTrack(options), result);
    assert.equal(result.attempts, 1);
    assert.equal(result.fallback, false);
    assert.deepEqual(result.track.starts[1 - first], track.starts[0]);
    assert.equal(result.minimumTurns[first], 20);
    assert.equal(result.minimumTurns[1 - first], 19);
    assert.deepEqual(result.track.outer, track.outer);
    assert.deepEqual(result.track.finish, track.finish);
    const saved = restoreGame(JSON.parse(JSON.stringify(createGame(first, result.track))));
    assert.deepEqual(saved.track.startTurns, result.minimumTurns);
    const rematch = trackForStarter(saved.track, 1 - first);
    assert.equal(rematch.id, track.id);
    assert.deepEqual(rematch.outer, track.outer);
    assert.deepEqual(rematch.inner, track.inner);
    assert.deepEqual(rematch.finish, track.finish);
    assert.deepEqual(rematch.startTurns, saved.track.startTurns.toReversed());
    assert.deepEqual(rematch.starts, saved.track.starts.toReversed());
    assert.deepEqual(minimumLapTurns(rematch), rematch.startTurns);
  }
});

test('rejects the previous layout even when racing it the other way', () => {
  const requestSeed = 554734691;
  const { track } = buildCandidate(requestSeed);
  const previousTrack = { ...track, finish: { ...track.finish, forward: [0, 1] } };
  assert.equal(maskDistance(trackGrid(track), trackGrid(previousTrack)), 0);
  const result = generateTrack({ requestSeed, previousTrack });
  assert.equal(result.rejected.tooSimilar, 1);
  assert.ok(maskDistance(trackGrid(result.track), trackGrid(previousTrack)) >= trackLimits.novelty);
});

test('the checked reserves each meet acceptance limits and cover one another', () => {
  const tracks = reserves.map(({ seed, minimumTurns }) => {
    const { track, variants } = buildCandidate(seed);
    assert.ok(copyValidTrack(track));
    assert.ok(fitsMessages(track));
    assert.deepEqual(minimumLapTurns(track), minimumTurns);
    assert.ok(Math.abs(minimumTurns[0] - minimumTurns[1]) <= 1);
    assert.ok(Math.min(...minimumTurns) >= trackLimits.minTurns);
    assert.ok(Math.max(...minimumTurns) <= trackLimits.maxTurns);
    assert.ok(narrowShare(track) >= trackLimits.minNarrowShare);
    assert.ok(narrowShare(track) <= trackLimits.maxNarrowShare);
    assert.ok(technicalFeatures(variants));
    return track;
  });
  assert.ok(maskDistance(...tracks.map(trackGrid)) >= 2 * trackLimits.novelty);
  for (const previousTrack of [...tracks, notebookTrack]) {
    const result = generateTrack({ requestSeed: 0, previousTrack, maxAttempts: 0 });
    assert.equal(result.fallback, true);
    assert.ok(
      maskDistance(trackGrid(previousTrack), trackGrid(result.track)) >= trackLimits.novelty,
    );
  }
  assert.throws(() => generateTrack({ requestSeed: 0, maxAttempts: 9 }), RangeError);
});

function minimumPlayedTurns(track, side) {
  const startingGame = createGame(side, track);
  startingGame.cars[1 - side].position = [-1, -1];
  const reached = new Set();
  let layer = [startingGame];
  for (let depth = 1; depth <= 20 && layer.length; depth += 1) {
    const nextLayer = [];
    for (const game of layer) {
      const destinations = legalMoves(game);
      const nextStates = destinations.length
        ? destinations.map((to) => playMove(game, to))
        : [crash(game)];
      for (const next of nextStates) {
        const { position, velocity, laps, finish } = next.cars[side];
        if (finish !== null) return depth;
        const key = JSON.stringify([position, velocity, laps]);
        if (reached.has(key)) continue;
        reached.add(key);
        nextLayer.push({ ...next, turn: side, moves: [] });
      }
    }
    layer = nextLayer;
  }
  return null;
}

test('the solver agrees with playing actual solo turns in either direction', () => {
  const track = {
    id: 'small-solver-test',
    seed: 1,
    generatorVersion,
    size: [8, 9],
    outer: [
      [0, 0],
      [8, 0],
      [8, 9],
      [0, 9],
    ],
    inner: [
      [3, 3],
      [5, 3],
      [5, 6],
      [3, 6],
    ],
    starts: [
      [1, 4],
      [2, 4],
    ],
    finish: {
      line: [
        [0, 4],
        [3, 4],
      ],
      forward: [0, -1],
    },
  };
  for (const direction of [-1, 1]) {
    track.finish.forward = [0, direction];
    const realTurns = [0, 1].map((side) => minimumPlayedTurns(track, side));
    assert.ok(realTurns.every(Number.isInteger));
    assert.deepEqual(minimumLapTurns(track), realTurns);
    assert.deepEqual(minimumLapTurns(track, trackGrid(track), 1), [null, null]);
  }
});
