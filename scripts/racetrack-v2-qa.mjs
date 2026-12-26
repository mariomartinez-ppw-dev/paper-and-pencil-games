import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  generateTrackV2,
  messageRectangle,
  v2Profiles,
} from '../src/games/racetrack/generation/v2.js';
import { validTrackGeometry } from '../src/games/racetrack/geometry.js';
import { minimumLapTurns } from '../src/games/racetrack/generation/solver.js';

const outputDirectory = resolve('output/playwright/racetrack-v2');
const count = Number(process.argv[2] ?? 1000);
const previewStart = 700_000;
const sampleStart = 910_000;
if (!Number.isInteger(count) || count < 1000) throw new RangeError('Run at least 1,000 tracks');
await mkdir(outputDirectory, { recursive: true });

const durations = [];
const records = [];
let previousTrack = null;
for (let index = 0; index < count; index += 1) {
  const started = performance.now();
  const result = generateTrackV2({
    seed: (previewStart + index) >>> 0,
    previousTrack,
    first: index % 2,
  });
  durations.push(performance.now() - started);
  if (!result.accepted || !validTrackGeometry(result.track)) {
    throw new Error(`Invalid generated track at request ${previewStart + index}`);
  }
  if (JSON.stringify(minimumLapTurns(result.track)) !== JSON.stringify(result.minimumTurns)) {
    throw new Error(`Wrong minimum turn count at request ${previewStart + index}`);
  }
  generateTrackV2({ seed: previewStart + index, previousTrack: result.track, maxAttempts: 0 });
  records.push({
    requestSeed: previewStart + index,
    seed: result.track.seed,
    profile: result.profile,
    minimumTurns: result.minimumTurns,
    minWidth: result.minWidth,
    attempts: result.attempts,
    fallback: result.fallback,
    rejected: result.rejected,
  });
  previousTrack = result.track;
}

const profiles = Object.fromEntries(
  v2Profiles.map((profile) => [profile, records.filter((row) => row.profile === profile).length]),
);
const attempts = records.reduce((sum, row) => sum + row.attempts, 0);
const fallbacks = records.filter((row) => row.fallback).length;
const firstAttempt = records.filter((row) => row.attempts === 1 && !row.fallback).length;
const fastest = records.map((row) => Math.min(...row.minimumTurns));
const slowest = records.map((row) => Math.max(...row.minimumTurns));
const rejected = records.reduce((counts, row) => {
  for (const [reason, amount] of Object.entries(row.rejected)) {
    counts[reason] = (counts[reason] ?? 0) + amount;
  }
  return counts;
}, {});
const sortedDurations = durations.toSorted((a, b) => a - b);
const percentile = (values, p) => values[Math.ceil((values.length - 1) * p)];
const summary = {
  requestedTracks: count,
  profiles,
  candidatesAccepted: count - fallbacks,
  attempts,
  candidateAcceptancePercent: ((count - fallbacks) / attempts) * 100,
  firstAttempt,
  firstAttemptPercent: (firstAttempt / count) * 100,
  rejected,
  fallbacks,
  fallbackPercent: (fallbacks / count) * 100,
  minWidth: Math.min(...records.map((row) => row.minWidth)),
  fastestMinimumTurns: { min: Math.min(...fastest), max: Math.max(...fastest) },
  slowestMinimumTurns: { min: Math.min(...slowest), max: Math.max(...slowest) },
  turnHistogram: {
    fastestStart: Object.fromEntries(
      [...new Set(fastest)]
        .sort((a, b) => a - b)
        .map((turn) => [turn, fastest.filter((value) => value === turn).length]),
    ),
    slowestStart: Object.fromEntries(
      [...new Set(slowest)]
        .sort((a, b) => a - b)
        .map((turn) => [turn, slowest.filter((value) => value === turn).length]),
    ),
  },
  generationMs: {
    median: percentile(sortedDurations, 0.5),
    p95: percentile(sortedDurations, 0.95),
    max: Math.max(...sortedDurations),
    total: durations.reduce((sum, time) => sum + time, 0),
  },
  durationByProfileMs: Object.fromEntries(
    v2Profiles.map((profile) => {
      const values = records
        .flatMap((row, index) => (row.profile === profile ? [durations[index]] : []))
        .toSorted((a, b) => a - b);
      return [profile, { median: percentile(values, 0.5), p95: percentile(values, 0.95) }];
    }),
  ),
};

await writeFile(resolve(outputDirectory, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
await writeFile(resolve(outputDirectory, 'tracks.json'), `${JSON.stringify(records, null, 2)}\n`);

let previewPrevious = null;
const previews = [];
for (let index = 0; index < 12; index += 1) {
  const requestSeed = sampleStart + index;
  const result = generateTrackV2({
    seed: requestSeed,
    previousTrack: previewPrevious,
    first: index % 2,
  });
  const message = messageRectangle(result.track);
  if (!message) throw new Error(`No free message area at sample request ${requestSeed}`);
  previews.push({ requestSeed, result, message });
  previewPrevious = result.track;
}
await writeFile(
  resolve(outputDirectory, 'sample.json'),
  `${JSON.stringify(
    previews.map(({ requestSeed, result, message }) => ({
      requestSeed,
      seed: result.track.seed,
      profile: result.profile,
      minimumTurns: result.minimumTurns,
      attempts: result.attempts,
      fallback: result.fallback,
      message,
    })),
    null,
    2,
  )}\n`,
);

const pathOf = (points) => `M${points.map(([x, y]) => `${x},${y}`).join('L')}Z`;
const renderTrack = ({ result, message }, index) => {
  const { track } = result;
  const [width, height] = track.size;
  const surface = `${pathOf(track.outer)}${pathOf(track.inner)}`;
  const grid = [
    ...Array.from({ length: width + 1 }, (_, x) => `M${x} 0v${height}`),
    ...Array.from({ length: height + 1 }, (_, y) => `M0 ${y}h${width}`),
  ].join('');
  const [a, b] = track.finish.line;
  const gate = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const forward = track.finish.forward;
  const arrowStart = [gate[0] - forward[0] * 2, gate[1] - forward[1] * 2];
  const arrowEnd = [gate[0] + forward[0] * 2, gate[1] + forward[1] * 2];
  return `<article class="track-card">
    <div class="card-heading"><strong>${String(index + 1).padStart(2, '0')} · ${result.profile}</strong><span>request ${previews[index].requestSeed}</span></div>
    <svg class="track-preview" viewBox="-0.4 -0.4 15.8 28.2" role="img" aria-label="${result.profile} generated track ${previews[index].requestSeed}">
      <defs><clipPath id="clip-${index}"><path d="${surface}" clip-rule="evenodd"/></clipPath></defs>
      <path d="${surface}" fill="#ffffff" fill-rule="evenodd"/>
      <path d="${grid}" clip-path="url(#clip-${index})"/>
      <path class="wall" d="${surface}"/>
      <path class="finish" d="M${a}L${b}"/>
      <path class="arrow" d="M${arrowStart}L${arrowEnd}" marker-end="url(#arrow-${index})"/>
      <defs><marker id="arrow-${index}" markerWidth="3" markerHeight="3" refX="2.2" refY="1.5" orient="auto"><path d="M0 0L3 1.5L0 3" fill="none" stroke="#25283d" stroke-width=".45"/></marker></defs>
      <circle class="start" cx="${track.starts[0][0]}" cy="${track.starts[0][1]}" r=".16"/><circle class="start" cx="${track.starts[1][0]}" cy="${track.starts[1][1]}" r=".16"/>
      <rect class="message-zone" x="${message.x}" y="${message.y}" width="${message.width}" height="${message.height}" rx=".15"/>
      <text class="message-label" x="${message.x + message.width / 2}" y="${message.y + message.height / 2}" text-anchor="middle" dominant-baseline="middle">${message.outsideBoard ? 'message margin' : 'message area'}</text>
    </svg>
    <div class="card-footer"><span>track seed ${track.seed}${result.fallback ? ' · reserve' : ''}</span><span>lap ${result.minimumTurns.join(' / ')}</span></div>
  </article>`;
};
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Racetrack v2 · 12 consecutive requests</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:28px;background:#eeece7;color:#25283d;font:16px/1.35 system-ui,sans-serif}header{display:flex;justify-content:space-between;align-items:end;gap:24px;margin:0 0 20px}h1{font-size:28px;margin:0}header p{margin:4px 0 0;color:#58677f}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.track-card{background:#fbfaf6;border:1px solid #b8b9b7;border-radius:14px;padding:12px 14px;display:grid;grid-template-rows:auto 1fr auto;min-width:0}.card-heading,.card-footer{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px}.card-heading strong{text-transform:capitalize}.card-heading span,.card-footer{color:#58677f}.track-preview{display:block;height:420px;max-height:50vh;width:100%;margin:8px auto}.track-preview path:not(.wall):not(.finish):not(.arrow){fill:none;stroke:#c8cfda;stroke-width:.045}.wall{fill:none;stroke:#25283d;stroke-width:.11;stroke-linejoin:round}.finish{stroke:#25283d;stroke-width:.17;stroke-dasharray:.34 .2}.arrow{fill:none;stroke:#25283d;stroke-width:.10}.start{fill:#108b59;stroke:#25283d;stroke-width:.08}.message-zone{fill:#e5e2dcdd;stroke:#758299;stroke-width:.075;stroke-dasharray:.18 .13}.message-label{fill:#58677f;font-size:.45px;font-weight:600;letter-spacing:.02px}.card-footer{font-size:12px;margin-top:2px}@media(max-width:1100px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}.track-preview{height:340px}}@media(max-width:700px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.track-preview{height:290px}}
</style><body><header><div><h1>Racetrack · generated silhouettes</h1><p>12 consecutive requests · seeds ${sampleStart}–${sampleStart + 11} · no selection</p></div><div>Generator v${2} · preview only</div></header><main class="grid">${previews.map(renderTrack).join('')}</main></body></html>`;
await writeFile(resolve(outputDirectory, 'preview.html'), html);
console.log(JSON.stringify(summary, null, 2));
