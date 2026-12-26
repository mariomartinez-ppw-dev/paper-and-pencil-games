import { validTrackGeometry } from '../geometry.js';
import { copyValidTrack, notebookTrack, trackForStarter } from '../track.js';
import { maskDistance } from './metrics.js';
import { minimumLapTurns, trackGrid } from './solver.js';
import { seededRandom } from './templates.js';
import { profilesV2 } from './templates-v2.js';

export const generatorVersionV2 = 2;
export const v2Profiles = Object.freeze(Object.keys(profilesV2));
export const v2Limits = Object.freeze({
  minTurns: 17,
  maxTurns: 24,
  novelty: 9,
  maxAttempts: 8,
});
export const v2Reserves = Object.freeze([
  { seed: 4, profile: 'oval', minimumTurns: [17, 17] },
  { seed: 6, profile: 'kidney', minimumTurns: [22, 21] },
  { seed: 3, profile: 'L', minimumTurns: [19, 19] },
  { seed: 0, profile: 'horseshoe', minimumTurns: [24, 24] },
  { seed: 5, profile: 'zigzag', minimumTurns: [20, 21] },
]);
export const v2Fallbacks = Object.freeze([
  ...v2Reserves,
  { seed: null, profile: 'notebook', minimumTurns: [18, 18] },
]);

const cross = ([ax, ay], [bx, by]) => ax * by - ay * bx;
const sub = ([ax, ay], [bx, by]) => [ax - bx, ay - by];
const signedArea = (points) =>
  points.reduce((sum, point, i) => sum + cross(point, points[(i + 1) % points.length]), 0);
const modulo = (value, length) => ((value % length) + length) % length;

function intersectOffsetLines(point, before, after, winding, distance) {
  const incoming = sub(point, before);
  const outgoing = sub(after, point);
  const normal = ([x, y]) => [
    -Math.sign(y) * winding * distance,
    Math.sign(x) * winding * distance,
  ];
  const a = normal(incoming);
  const b = normal(outgoing);
  const p = [point[0] + a[0], point[1] + a[1]];
  const q = [point[0] + b[0], point[1] + b[1]];
  const denominator = cross(incoming, outgoing);
  if (!denominator) return p;
  const t = cross(sub(q, p), outgoing) / denominator;
  return [p[0] + incoming[0] * t, p[1] + incoming[1] * t];
}

export function offsetCenterRoute(route, distance) {
  const winding = Math.sign(signedArea(route));
  if (!winding || !Number.isInteger(distance)) return null;
  const result = route.map((point, index) =>
    intersectOffsetLines(
      point,
      route[modulo(index - 1, route.length)],
      route[(index + 1) % route.length],
      winding,
      distance,
    ),
  );
  return result.every((point) => point.every(Number.isInteger)) ? result : null;
}

function transformPoint([x, y], reflectX, reflectY, proportion, shift) {
  const centerX = 7.5;
  const centerY = 11.5;
  const nextX = (x - centerX) * proportion[0] * (reflectX ? -1 : 1) + centerX + shift[0];
  const nextY = (y - centerY) * proportion[1] * (reflectY ? -1 : 1) + centerY + shift[1];
  return [Math.round(nextX), Math.round(nextY)];
}

function candidateDetails(seed) {
  let state = seed >>> 0;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return (value ^ (value >>> 14)) >>> 0;
  };
  const choose = (items) => items[random() % items.length];
  const profile = choose(v2Profiles);
  const variant = random() % profilesV2[profile].length;
  const route = profilesV2[profile][variant];
  const reflectX = Boolean(random() & 1);
  const reflectY = Boolean(random() & 1);
  const forwardSign = random() & 1 ? 1 : -1;
  const proportion = [1, 1];
  const unshifted = route.map((point) =>
    transformPoint(point, reflectX, reflectY, proportion, [0, 0]),
  );
  const xRange = [
    2 - Math.min(...unshifted.map(([x]) => x)),
    13 - Math.max(...unshifted.map(([x]) => x)),
  ];
  const yRange = [
    2 - Math.min(...unshifted.map(([, y]) => y)),
    21 - Math.max(...unshifted.map(([, y]) => y)),
  ];
  const shift = [
    xRange[0] <= xRange[1] ? xRange[0] + (random() % (xRange[1] - xRange[0] + 1)) : 0,
    yRange[0] <= yRange[1] ? yRange[0] + (random() % (yRange[1] - yRange[0] + 1)) : 0,
  ];
  const transformed = unshifted.map(([x, y]) => [x + shift[0], y + shift[1]]);
  return { profile, variant, route: transformed, reflectX, reflectY, forwardSign };
}

export function buildCandidateV2(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError('Invalid seed');
  const detail = candidateDetails(seed);
  const outer = offsetCenterRoute(detail.route, -2);
  const inner = offsetCenterRoute(detail.route, 2);
  if (!outer || !inner) return { ...detail, track: null };

  // The leftmost/uppermost axis-aligned route edge is the fixed location for
  // this preview build's gate. Reflections vary its side and race direction.
  const eligible = detail.route.flatMap((start, index) => {
    const end = detail.route[(index + 1) % detail.route.length];
    const [dx, dy] = sub(end, start);
    return dx === 0 &&
      dy !== 0 &&
      Math.min(start[0], end[0]) <= Math.min(...detail.route.map((p) => p[0]))
      ? [{ index, start, end }]
      : [];
  });
  const gate = eligible.sort(
    (a, b) => Math.min(a.start[1], a.end[1]) - Math.min(b.start[1], b.end[1]),
  )[0];
  if (!gate) return { ...detail, track: null };
  const tangent = sub(gate.end, gate.start).map((value) => Math.sign(value));
  const winding = Math.sign(signedArea(detail.route));
  const inward = [-tangent[1] * winding, tangent[0] * winding];
  const center = gate.start.map((value, axis) => Math.round((value + gate.end[axis]) / 2));
  const outerGate = center.map((value, axis) => value - inward[axis] * 2);
  const innerGate = center.map((value, axis) => value + inward[axis] * 2);
  const finish = {
    line: [outerGate, innerGate],
    forward: tangent.map((value) => value * detail.forwardSign),
  };
  const starts = [1, 3].map((step) => outerGate.map((value, axis) => value + inward[axis] * step));
  const track = {
    id: `track-${generatorVersionV2}-${seed}`,
    seed,
    generatorVersion: generatorVersionV2,
    size: [15, 23],
    outer,
    inner,
    starts,
    finish,
  };
  return { ...detail, track };
}

export function widthSamples(track) {
  // Distance between the two contours at every road lattice point's nearest
  // outer/inner wall. A valid width of four leaves at least two points interior.
  const grid = trackGrid(track);
  const pointDistance = (point, [a, b]) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const ratio = Math.max(
      0,
      Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy)),
    );
    return Math.hypot(point[0] - a[0] - dx * ratio, point[1] - a[1] - dy * ratio);
  };
  const segments = (wall) => wall.map((start, index) => [start, wall[(index + 1) % wall.length]]);
  const outerWalls = segments(track.outer);
  const innerWalls = segments(track.inner);
  const widths = grid.points.flatMap((point, index) =>
    grid.mask[index]
      ? [
          Math.min(...outerWalls.map((wall) => pointDistance(point, wall))) +
            Math.min(...innerWalls.map((wall) => pointDistance(point, wall))),
        ]
      : [],
  );
  return widths;
}

export function messageRectangle(track) {
  const inside = (point, polygon) =>
    polygon.reduce((within, [ax, ay], index) => {
      const [bx, by] = polygon[(index + 1) % polygon.length];
      return ay > point[1] !== by > point[1] &&
        point[0] < ax + ((bx - ax) * (point[1] - ay)) / (by - ay)
        ? !within
        : within;
    }, false);
  const side = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  const onSegment = (a, b, point) =>
    Math.abs(side(a, b, point)) < 1e-8 &&
    point[0] >= Math.min(a[0], b[0]) &&
    point[0] <= Math.max(a[0], b[0]) &&
    point[1] >= Math.min(a[1], b[1]) &&
    point[1] <= Math.max(a[1], b[1]);
  const intersects = (a, b, c, d) =>
    side(a, b, c) * side(a, b, d) <= 0 &&
    side(c, d, a) * side(c, d, b) <= 0 &&
    Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])) <=
      Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) &&
    Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])) <=
      Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1]));
  const square = 0.5;
  const columns = Math.round(track.size[0] / square);
  const rows = Math.round(track.size[1] / square);
  const free = Array.from({ length: rows }, () => Array(columns).fill(false));
  const safeIn = (polygon, points, rectangleEdges, shouldBeInside) => {
    if (
      points.some((point) =>
        polygon.some((start, index) =>
          onSegment(start, polygon[(index + 1) % polygon.length], point),
        ),
      ) ||
      points.some((point) => inside(point, polygon) !== shouldBeInside)
    )
      return false;
    return !polygon.some((start, index) => {
      const end = polygon[(index + 1) % polygon.length];
      return (
        rectangleEdges.some(([a, b]) => intersects(start, end, a, b)) ||
        (start[0] > rectangleEdges[0][0][0] &&
          start[0] < rectangleEdges[1][1][0] &&
          start[1] > rectangleEdges[0][0][1] &&
          start[1] < rectangleEdges[2][2][1])
      );
    });
  };
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = column * square;
      const y = row * square;
      const corners = [
        [x, y],
        [x + square, y],
        [x + square, y + square],
        [x, y + square],
      ];
      const points = [...corners, [x + square / 2, y + square / 2]];
      const rectangleEdges = corners.map((point, index) => [point, corners[(index + 1) % 4]]);
      free[row][column] =
        safeIn(track.inner, points, rectangleEdges, true) ||
        safeIn(track.outer, points, rectangleEdges, false);
    }
  }

  let best = null;
  const heights = Array(columns).fill(0);
  for (let row = 0; row < rows; row += 1) {
    const stack = [];
    for (let column = 0; column <= columns; column += 1) {
      heights[column] = column < columns && free[row][column] ? heights[column] + 1 : 0;
      while (stack.length && heights[stack.at(-1)] > heights[column]) {
        const index = stack.pop();
        const height = heights[index];
        const left = (stack.at(-1) ?? -1) + 1;
        const width = column - left;
        if (width < 7 || height < 4) continue;
        const x = left * square;
        const y = (row - height + 1) * square;
        const boxWidth = width * square;
        const boxHeight = height * square;
        const area = boxWidth * boxHeight;
        const centerDistance = (x + boxWidth / 2 - 7.5) ** 2 + (y + boxHeight / 2 - 11.5) ** 2;
        if (
          !best ||
          area > best.area ||
          (area === best.area && centerDistance < best.centerDistance)
        ) {
          best = { x, y, width: boxWidth, height: boxHeight, area, centerDistance };
        }
      }
      stack.push(column);
    }
  }
  if (best && best.area >= 24) {
    return { x: best.x, y: best.y, width: best.width, height: best.height, outsideBoard: false };
  }
  return { x: 3.5, y: 24, width: 8, height: 3, outsideBoard: true };
}

function validateCandidateV2({ seed, first = 0 }) {
  const detail = buildCandidateV2(seed);
  const track = detail.track && copyValidTrack(detail.track);
  if (!track || !validTrackGeometry(track))
    return { accepted: false, reason: 'geometry', ...detail };
  const widths = widthSamples(track);
  const minWidth = Math.min(...widths);
  if (minWidth < 4) return { accepted: false, reason: 'width', minWidth, ...detail };
  const grid = trackGrid(track);
  const minimumTurns = minimumLapTurns(track, grid, 32);
  if (
    minimumTurns.some((turn) => turn === null) ||
    Math.abs(minimumTurns[0] - minimumTurns[1]) > 1
  ) {
    return { accepted: false, reason: 'fairness', minimumTurns, minWidth, ...detail };
  }
  if (
    Math.min(...minimumTurns) < v2Limits.minTurns ||
    Math.max(...minimumTurns) > v2Limits.maxTurns
  ) {
    return { accepted: false, reason: 'turns', minimumTurns, minWidth, ...detail };
  }
  const messageRect = messageRectangle(track);
  const assigned = trackForStarter({ ...track, startTurns: minimumTurns }, first);
  return {
    ...detail,
    accepted: true,
    track: assigned,
    profile: detail.profile,
    minimumTurns: assigned.startTurns,
    minWidth,
    messageRect,
  };
}

function profileFor(track) {
  return track?.generatorVersion === generatorVersionV2 && Number.isInteger(track.seed)
    ? buildCandidateV2(track.seed).profile
    : null;
}

export function generateTrackV2({
  seed,
  first = 0,
  previousTrack = null,
  maxAttempts = v2Limits.maxAttempts,
}) {
  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    ![0, 1].includes(first) ||
    !Number.isInteger(maxAttempts) ||
    maxAttempts < 0 ||
    maxAttempts > v2Limits.maxAttempts
  )
    throw new RangeError('Invalid Racetrack generation request');
  const previous = previousTrack && copyValidTrack(previousTrack);
  if (previousTrack && !previous) throw new RangeError('Invalid previous Racetrack track');
  const previousProfile = profileFor(previous);
  const previousGrid = previous ? trackGrid(previous) : null;
  const random = seededRandom(seed);
  const rejected = {};
  const reject = (reason) => {
    rejected[reason] = (rejected[reason] ?? 0) + 1;
  };

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const candidateSeed = attempt === 1 ? seed : random();
    const result = validateCandidateV2({ seed: candidateSeed, first });
    if (!result.accepted) {
      reject(result.reason);
      continue;
    }
    if (result.profile === previousProfile) {
      reject('sameSilhouette');
      continue;
    }
    if (previousGrid && maskDistance(trackGrid(result.track), previousGrid) < v2Limits.novelty) {
      reject('tooSimilar');
      continue;
    }
    return { ...result, attempts: attempt, rejected, fallback: false };
  }

  const start = seed % v2Fallbacks.length;
  for (let offset = 0; offset < v2Fallbacks.length; offset += 1) {
    const reserve = v2Fallbacks[(start + offset) % v2Fallbacks.length];
    const track =
      reserve.profile === 'notebook'
        ? notebookTrack
        : copyValidTrack(buildCandidateV2(reserve.seed).track);
    if (!track || !validTrackGeometry(track)) continue;
    if (
      reserve.profile !== 'notebook' &&
      JSON.stringify(minimumLapTurns(track)) !== JSON.stringify(reserve.minimumTurns)
    )
      continue;
    if (reserve.profile === previousProfile) continue;
    if (previousGrid && maskDistance(trackGrid(track), previousGrid) < v2Limits.novelty) continue;
    const assigned = trackForStarter(
      { ...copyValidTrack(track), startTurns: reserve.minimumTurns },
      first,
    );
    return {
      accepted: true,
      track: assigned,
      profile: reserve.profile,
      minimumTurns: assigned.startTurns,
      minWidth: Math.min(...widthSamples(assigned)),
      messageRect: messageRectangle(assigned),
      attempts: maxAttempts,
      rejected,
      fallback: true,
    };
  }
  throw new Error('No checked Racetrack v2 reserve fits the previous track');
}
