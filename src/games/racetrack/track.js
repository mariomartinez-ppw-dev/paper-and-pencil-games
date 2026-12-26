import { validTrackGeometry } from './geometry.js';

export const notebookTrack = {
  id: 'notebook',
  seed: null,
  generatorVersion: null,
  size: [15, 23],
  outer: [
    [2, 0],
    [13, 0],
    [15, 2],
    [15, 21],
    [13, 23],
    [2, 23],
    [0, 21],
    [0, 2],
  ],
  inner: [
    [5, 4],
    [10, 4],
    [11, 5],
    [11, 9],
    [9, 11],
    [9, 12],
    [11, 14],
    [11, 18],
    [10, 19],
    [5, 19],
    [4, 18],
    [4, 5],
  ],
  starts: [
    [1, 12],
    [3, 12],
  ],
  finish: {
    line: [
      [0, 12],
      [4, 12],
    ],
    forward: [0, -1],
  },
};

const maxSize = [15, 23];
const maxWallPoints = (maxSize[0] + 1) * (maxSize[1] + 1);
const isPair = (value, check) =>
  Array.isArray(value) && value.length === 2 && check(value[0]) && check(value[1]);
const natural = (value) => Number.isSafeInteger(value) && value >= 0;

export function copyValidTrack(source) {
  if (
    typeof source?.id !== 'string' ||
    !source.id.trim() ||
    !isPair(source.size, (length) => Number.isSafeInteger(length) && length > 0) ||
    source.size.some((length, axis) => length > maxSize[axis])
  ) {
    return null;
  }

  const { id, seed, generatorVersion, size, outer, inner, starts, finish, startTurns } = source;
  const fixed = id === notebookTrack.id;
  const metadataValid = fixed
    ? seed === null && generatorVersion === null
    : natural(seed) && natural(generatorVersion) && generatorVersion > 0;
  const isPoint = (value) =>
    isPair(value, Number.isFinite) &&
    value.every((coordinate, axis) => coordinate >= 0 && coordinate <= size[axis]);
  const isWall = (value) =>
    Array.isArray(value) &&
    value.length >= 3 &&
    value.length <= maxWallPoints &&
    Array.from(value).every(isPoint);
  if (
    !metadataValid ||
    (Object.hasOwn(source, 'startTurns') &&
      (fixed ||
        !isPair(startTurns, (turns) => natural(turns) && turns > 0) ||
        Math.abs(startTurns[0] - startTurns[1]) > 1)) ||
    !isWall(outer) ||
    !isWall(inner) ||
    !isPair(starts, (point) => isPoint(point) && point.every(Number.isInteger)) ||
    !isPair(finish?.line, isPoint) ||
    !isPair(finish?.forward, Number.isFinite)
  ) {
    return null;
  }

  const track = {
    id,
    seed,
    generatorVersion,
    size: [...size],
    outer: outer.map((point) => [...point]),
    inner: inner.map((point) => [...point]),
    starts: starts.map((point) => [...point]),
    ...(startTurns && { startTurns: [...startTurns] }),
    finish: {
      line: finish.line.map((point) => [...point]),
      forward: [...finish.forward],
    },
  };
  if (fixed) return JSON.stringify(track) === JSON.stringify(notebookTrack) ? track : null;
  return validTrackGeometry(track) ? track : null;
}

export function trackForStarter(track, first) {
  const { startTurns } = track;
  if (!startTurns || startTurns[first] >= startTurns[1 - first]) return track;
  return { ...track, starts: track.starts.toReversed(), startTurns: startTurns.toReversed() };
}
