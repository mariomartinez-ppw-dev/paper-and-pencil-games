import { columns, distancesFrom, neighbors, rows, starts, validBoard } from './board.js';

const directDistance = columns + rows - 2;
export const defaultDifficulty = 'medium';

export const profiles = Object.freeze({
  easy: {
    distance: directDistance,
    maxDistance: directDistance,
    minLoops: 48,
    minDeadEnds: 0,
    maxDeadEnds: 1,
    minChokePoints: 0,
    maxChokePoints: 0,
    scattered: 10,
  },
  medium: {
    distance: directDistance + 2,
    maxDistance: directDistance + 6,
    minLoops: 28,
    minDeadEnds: 0,
    maxDeadEnds: 6,
    minChokePoints: 0,
    maxChokePoints: 2,
    scattered: 8,
  },
  hard: {
    distance: directDistance + 6,
    maxDistance: directDistance + 16,
    minLoops: 16,
    minDeadEnds: 2,
    maxDeadEnds: 9,
    minChokePoints: 3,
    maxChokePoints: Infinity,
    scattered: 10,
  },
});

export const difficulties = Object.freeze(Object.keys(profiles));
export const validDifficulty = (value) => difficulties.includes(value);

export function measureBoard(bushes) {
  if (!validBoard(bushes)) return null;
  const fromStart = distancesFrom(starts[0], bushes);
  const fromGoal = distancesFrom(starts[1], bushes);
  const distance = fromStart.get(starts[1]);
  const routeLayers = Array.from({ length: distance + 1 }, () => []);
  let deadEnds = 0;
  let degrees = 0;

  for (const [point, step] of fromStart) {
    const degree = neighbors(point, bushes).length;
    degrees += degree;
    if (degree === 1) deadEnds++;
    if (step + fromGoal.get(point) === distance) routeLayers[step].push(degree);
  }

  return {
    distance,
    // Edges beyond a spanning tree measure independent alternatives anywhere on the board.
    loops: degrees / 2 - fromStart.size + 1,
    deadEnds,
    // A layer with one vertex is unavoidable among routes of minimum length.
    chokePoints: routeLayers.slice(1, -1).filter((layer) => layer.length === 1 && layer[0] === 2)
      .length,
  };
}

export function fitsDifficulty(metrics, difficulty) {
  if (!metrics || !validDifficulty(difficulty)) return false;
  const profile = profiles[difficulty];
  return (
    metrics.distance >= profile.distance &&
    metrics.distance <= profile.maxDistance &&
    metrics.loops >= profile.minLoops &&
    metrics.deadEnds >= profile.minDeadEnds &&
    metrics.deadEnds <= profile.maxDeadEnds &&
    metrics.chokePoints >= profile.minChokePoints &&
    metrics.chokePoints <= profile.maxChokePoints
  );
}
