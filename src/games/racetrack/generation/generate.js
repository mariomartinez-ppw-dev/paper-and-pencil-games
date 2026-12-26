import { copyValidTrack, trackForStarter } from '../track.js';
import { fitsMessages, maskDistance, narrowShare, technicalFeatures } from './metrics.js';
import { minimumLapTurns, trackGrid } from './solver.js';
import { buildCandidate, generatorVersion, seededRandom } from './templates.js';

// Calibrated on 800 candidates. The lower width limit is the flowing pool's
// 20th percentile; the upper one rounds the technical pool's 90th percentile.
export const trackLimits = {
  minNarrowShare: 2.3,
  maxNarrowShare: 39,
  technicalShare: 20,
  novelty: 9,
  minTurns: 18,
  maxTurns: 20,
  attempts: 8,
};

// Checked by the generation tests. With a mask distance of 25.64%, these
// reserves cannot both be closer than 9% to the previous track.
export const reserves = [
  { seed: 1054248852, minimumTurns: [19, 19] },
  { seed: 2262641206, minimumTurns: [20, 20] },
];

function finish(track, minimumTurns, first, narrow, attempts, rejected, fallback) {
  const assigned = trackForStarter({ ...track, startTurns: minimumTurns }, first);
  return {
    track: assigned,
    minimumTurns: assigned.startTurns,
    narrowShare: narrow,
    style: narrow < trackLimits.technicalShare ? 'flowing' : 'technical',
    attempts,
    rejected,
    fallback,
  };
}

export function generateTrack({
  requestSeed,
  version = generatorVersion,
  previousTrack = null,
  first = 0,
  maxAttempts = trackLimits.attempts,
}) {
  if (
    version !== generatorVersion ||
    !Number.isInteger(requestSeed) ||
    requestSeed < 0 ||
    requestSeed > 0xffffffff ||
    ![0, 1].includes(first) ||
    !Number.isInteger(maxAttempts) ||
    maxAttempts < 0 ||
    maxAttempts > trackLimits.attempts
  ) {
    throw new RangeError('Invalid Racetrack generation request');
  }

  const previous = previousTrack && copyValidTrack(previousTrack);
  if (previousTrack && !previous) throw new RangeError('Invalid previous Racetrack track');
  const priorGrid = previous ? trackGrid(previous) : null;
  const random = seededRandom(requestSeed);
  const rejected = {};
  const reject = (reason) => {
    rejected[reason] = (rejected[reason] ?? 0) + 1;
  };

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const seed = attempt === 1 ? requestSeed : random();
    const { track: candidate, variants } = buildCandidate(seed, version);
    const track = copyValidTrack(candidate);
    if (!track || !fitsMessages(track)) {
      reject('geometry');
      continue;
    }
    const narrow = narrowShare(track);
    if (narrow < trackLimits.minNarrowShare || !technicalFeatures(variants)) {
      reject('tooSimple');
      continue;
    }
    if (narrow > trackLimits.maxNarrowShare) {
      reject('tooNarrow');
      continue;
    }
    const grid = trackGrid(track);
    if (priorGrid && maskDistance(grid, priorGrid) < trackLimits.novelty) {
      reject('tooSimilar');
      continue;
    }
    const minimumTurns = minimumLapTurns(track, grid, trackLimits.maxTurns);
    if (minimumTurns.includes(null)) {
      reject('turnLimit');
      continue;
    }
    if (Math.min(...minimumTurns) < trackLimits.minTurns) {
      reject('tooShort');
      continue;
    }
    if (Math.max(...minimumTurns) - Math.min(...minimumTurns) > 1) {
      reject('unfair');
      continue;
    }
    return finish(track, minimumTurns, first, narrow, attempt, rejected, false);
  }

  const choices = requestSeed % 2 ? reserves.toReversed() : reserves;
  for (const { seed, minimumTurns } of choices) {
    const { track } = buildCandidate(seed, version);
    if (!priorGrid || maskDistance(trackGrid(track), priorGrid) >= trackLimits.novelty) {
      return finish(track, minimumTurns, first, narrowShare(track), maxAttempts, rejected, true);
    }
  }
  throw new Error('No Racetrack reserve differs from the previous track');
}
