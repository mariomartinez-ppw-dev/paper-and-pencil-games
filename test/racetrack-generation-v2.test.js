import assert from 'node:assert/strict';
import test from 'node:test';
import { validTrackGeometry } from '../src/games/racetrack/geometry.js';
import {
  buildCandidateV2,
  generateTrackV2,
  generatorVersionV2,
  messageRectangle,
  v2Limits,
  v2Fallbacks,
  v2Profiles,
  v2Reserves,
  widthSamples,
} from '../src/games/racetrack/generation/v2.js';
import { maskDistance } from '../src/games/racetrack/generation/metrics.js';
import { minimumLapTurns, trackGrid } from '../src/games/racetrack/generation/solver.js';
import { createGame, restoreGame } from '../src/games/racetrack/Game.js';
import { notebookTrack } from '../src/games/racetrack/track.js';

function assertNoAcuteCorners(polygon) {
  const area = polygon.reduce((sum, point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    return sum + point[0] * next[1] - point[1] * next[0];
  }, 0);
  for (let index = 0; index < polygon.length; index += 1) {
    const before = polygon[(index + polygon.length - 1) % polygon.length];
    const point = polygon[index];
    const after = polygon[(index + 1) % polygon.length];
    const incoming = [point[0] - before[0], point[1] - before[1]];
    const outgoing = [after[0] - point[0], after[1] - point[1]];
    const cross = incoming[0] * outgoing[1] - incoming[1] * outgoing[0];
    const dot = incoming[0] * outgoing[0] + incoming[1] * outgoing[1];
    const turn = Math.abs((Math.atan2(cross, dot) * 180) / Math.PI);
    const interior = cross * area > 0 ? 180 - turn : 180 + turn;
    assert.ok(interior >= 90 - 1e-8, `interior angle ${interior}° at ${point}`);
  }
}

test('version 2 is deterministic and creates five grid-aligned, non-crossing silhouettes', () => {
  const seen = new Set();
  for (let seed = 0; seed < 80; seed += 1) {
    const candidate = buildCandidateV2(seed);
    const result = generateTrackV2({ seed });
    assert.equal(candidate.track.generatorVersion, generatorVersionV2);
    assert.deepEqual(generateTrackV2({ seed }), result);
    assert.ok(result.accepted, `seed ${seed}: ${result.reason}`);
    assert.ok(validTrackGeometry(result.track), `seed ${seed} crosses or has an invalid loop`);
    for (const wall of [result.track.outer, result.track.inner]) {
      for (const point of wall) assert.ok(point.every(Number.isInteger));
      assertNoAcuteCorners(wall);
    }
    assert.ok(Math.min(...widthSamples(result.track)) >= 4);
    assert.ok(
      result.minimumTurns.every((turn) => turn >= v2Limits.minTurns && turn <= v2Limits.maxTurns),
    );
    assert.ok(Math.abs(result.minimumTurns[0] - result.minimumTurns[1]) <= 1);
    assert.deepEqual(minimumLapTurns(result.track), result.track.startTurns);
    assert.ok(messageRectangle(result.track));
    const saved = restoreGame(JSON.parse(JSON.stringify(createGame(0, result.track))));
    assert.deepEqual(saved.track, JSON.parse(JSON.stringify(result.track)));
    seen.add(candidate.profile);
  }
  assert.deepEqual([...seen].sort(), [...v2Profiles].sort());
});

test('tracks requested with consecutive seeds do not repeat the previous silhouette', () => {
  let previous = null;
  let previousProfile = null;
  for (let seed = 4000; seed < 4040; seed += 1) {
    const result = generateTrackV2({ seed, previousTrack: previous });
    assert.ok(result.accepted);
    assert.notEqual(result.profile, previousProfile);
    if (previous) {
      assert.ok(maskDistance(trackGrid(previous), trackGrid(result.track)) >= v2Limits.novelty);
    }
    previous = result.track;
    previousProfile = result.profile;
  }
});

test('the checked fallback set has one valid, fair reserve per silhouette', () => {
  assert.deepEqual(
    v2Reserves.map(({ profile }) => [...v2Profiles].indexOf(profile)).sort((a, b) => a - b),
    [0, 1, 2, 3, 4],
  );
  const tracks = v2Reserves.map(({ seed, minimumTurns }) => {
    const result = generateTrackV2({ seed, maxAttempts: 1 });
    assert.equal(result.fallback, false);
    assert.deepEqual(result.minimumTurns.toSorted(), minimumTurns.toSorted());
    return result.track;
  });
  for (let index = 0; index < tracks.length; index += 1) {
    for (let other = index + 1; other < tracks.length; other += 1) {
      assert.ok(
        maskDistance(trackGrid(tracks[index]), trackGrid(tracks[other])) >= v2Limits.novelty,
      );
    }
  }
  for (const previousTrack of tracks) {
    const fallback = generateTrackV2({ seed: 0, previousTrack, maxAttempts: 0 });
    assert.equal(fallback.fallback, true);
    assert.notEqual(
      fallback.profile,
      previousTrack.seed === null ? null : buildCandidateV2(previousTrack.seed).profile,
    );
    assert.ok(
      maskDistance(trackGrid(previousTrack), trackGrid(fallback.track)) >= v2Limits.novelty,
    );
  }
  assert.equal(v2Fallbacks.at(-1).profile, 'notebook');
  assert.equal(v2Fallbacks.at(-1).seed, null);
  assert.deepEqual(minimumLapTurns(notebookTrack), [18, 18]);
});

test('the assigned faster start belongs to the second player', () => {
  for (const first of [0, 1]) {
    const result = generateTrackV2({ seed: 44220, first });
    assert.ok(result.accepted);
    assert.deepEqual(result.track.startTurns, result.minimumTurns);
    assert.ok(result.minimumTurns[first] >= result.minimumTurns[1 - first]);
  }
});
