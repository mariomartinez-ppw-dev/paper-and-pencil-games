import { mkdirSync, writeFileSync } from 'node:fs';
import { generateTrack, trackLimits } from '../src/games/racetrack/generation/generate.js';
import { buildCandidate, seededRandom } from '../src/games/racetrack/generation/templates.js';
import {
  fitsMessages,
  maskDistance,
  narrowShare,
  technicalFeatures,
} from '../src/games/racetrack/generation/metrics.js';
import { minimumLapTurns, trackGrid } from '../src/games/racetrack/generation/solver.js';
import { copyValidTrack, notebookTrack } from '../src/games/racetrack/track.js';

const folder = 'output/playwright/racetrack-generation';
const write = (name, data) =>
  writeFileSync(`${folder}/${name}.json`, JSON.stringify(data, null, 2) + '\n');
const quantile = (values, fraction) => {
  const ordered = values.toSorted((a, b) => a - b);
  return ordered[Math.floor(fraction * (ordered.length - 1))];
};
const calibrationSeed = 16082405;
const validationSeed = 24251601;
mkdirSync(folder, { recursive: true });

function calibrate() {
  const nextSeed = seededRandom(calibrationSeed);
  const records = [];
  let previousGrid;
  for (let index = 0; index < 800; index += 1) {
    const seed = nextSeed();
    const { track: candidate, profile, variants } = buildCandidate(seed);
    const track = copyValidTrack(candidate);
    const geometry = Boolean(track) && fitsMessages(track);
    const grid = geometry ? trackGrid(track) : null;
    const distance = previousGrid && grid ? maskDistance(previousGrid, grid) : null;
    records.push({
      seed,
      profile,
      validGeometry: geometry,
      narrowShare: track && narrowShare(track),
      technicalFeatures: technicalFeatures(variants),
      minimumTurns: grid ? minimumLapTurns(track, grid, 28) : null,
      distance,
    });
    previousGrid = grid;
  }
  const minimumTurns = records
    .flatMap((record) => record.minimumTurns ?? [])
    .filter(Number.isInteger);
  const summary = {
    candidates: records.length,
    validGeometry: records.filter((record) => record.validGeometry).length,
    verifiedFromBothStarts: records.filter((record) => record.minimumTurns?.every(Number.isInteger))
      .length,
    minimumTurns: [Math.min(...minimumTurns), Math.max(...minimumTurns)],
    profiles: Object.fromEntries(
      ['flowing', 'technical'].map((name) => {
        const group = records.filter((record) => record.profile === name && record.validGeometry);
        return [
          name,
          {
            count: group.length,
            narrowPercentiles: [0, 0.1, 0.2, 0.5, 0.9, 1].map((q) =>
              quantile(
                group.map((record) => record.narrowShare),
                q,
              ),
            ),
          },
        ];
      }),
    ),
    distancePercentiles: [0.2, 0.5, 0.9].map((q) =>
      quantile(records.map(({ distance }) => distance).filter(Number.isFinite), q),
    ),
  };
  write('calibracion', { summary, records });
  return summary;
}

function validate() {
  const nextSeed = seededRandom(validationSeed);
  const records = [];
  const samples = [];
  const layouts = new Set();
  let previousTrack = notebookTrack;
  for (let index = 0; layouts.size < 1000 && index < 2000; index += 1) {
    const requestSeed = nextSeed();
    const first = index % 2;
    const started = performance.now();
    const result = generateTrack({ requestSeed, previousTrack, first });
    const elapsedMs = performance.now() - started;
    const { track, minimumTurns, narrowShare, style, attempts, rejected, fallback } = result;
    if (
      !copyValidTrack(track) ||
      !fitsMessages(track) ||
      minimumTurns.some(
        (turns) =>
          !Number.isInteger(turns) || turns < trackLimits.minTurns || turns > trackLimits.maxTurns,
      ) ||
      minimumTurns[first] < minimumTurns[1 - first] ||
      Math.abs(minimumTurns[0] - minimumTurns[1]) > 1
    )
      throw new Error(`Invalid accepted track at request ${index + 1}`);
    const novelty = maskDistance(trackGrid(track), trackGrid(previousTrack));
    if (novelty < trackLimits.novelty) throw new Error(`Repeated track at request ${index + 1}`);
    // Check reserves from scratch as well; generation normally reuses their checked times.
    if (fallback && JSON.stringify(minimumTurns) !== JSON.stringify(minimumLapTurns(track))) {
      throw new Error('Incorrect reserve minimum');
    }

    layouts.add(JSON.stringify([track.outer, track.inner]));
    records.push({
      requestSeed,
      first,
      seed: track.seed,
      direction: track.finish.forward[1],
      minimumTurns,
      narrowShare,
      style,
      novelty,
      attempts,
      rejected,
      fallback,
      elapsedMs,
    });
    if (index < 12) samples.push({ ...records.at(-1), track });
    previousTrack = track;
  }
  if (layouts.size < 1000) throw new Error('Fewer than 1,000 distinct Racetrack layouts');
  const fallbacks = records.filter((record) => record.fallback).length;
  const attempts = records.reduce((count, record) => count + record.attempts, 0);
  const rejected = {};
  for (const record of records) {
    for (const [reason, count] of Object.entries(record.rejected)) {
      rejected[reason] = (rejected[reason] ?? 0) + count;
    }
  }
  const turns = records.flatMap((record) => record.minimumTurns);
  const elapsedMs = records.map((record) => record.elapsedMs);
  const summary = {
    requests: records.length,
    distinctLayouts: layouts.size,
    attempts,
    acceptedCandidates: records.length - fallbacks,
    acceptedCandidatePercent: (100 * (records.length - fallbacks)) / attempts,
    firstAttempt: records.filter((record) => record.attempts === 1 && !record.fallback).length,
    fallbacks,
    rejected,
    directions: {
      clockwise: records.filter((record) => record.direction === -1).length,
      counterclockwise: records.filter((record) => record.direction === 1).length,
    },
    styles: {
      flowing: records.filter((record) => record.style === 'flowing').length,
      technical: records.filter((record) => record.style === 'technical').length,
    },
    balancedStarts: records.filter((record) => record.minimumTurns[0] === record.minimumTurns[1])
      .length,
    minimumTurns: {
      min: Math.min(...turns),
      median: quantile(turns, 0.5),
      max: Math.max(...turns),
    },
    elapsedMs: {
      median: quantile(elapsedMs, 0.5),
      p95: quantile(elapsedMs, 0.95),
      max: Math.max(...elapsedMs),
    },
  };
  write('validacion', { summary, records });
  write('muestra', samples);
  return summary;
}

console.log(JSON.stringify(process.argv[2] === 'calibration' ? calibrate() : validate()));
