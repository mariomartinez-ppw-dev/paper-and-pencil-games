export const columns = 8;
export const rows = 13;
export const pointCount = columns * rows;
export const starts = Object.freeze([(rows - 1) * columns, columns - 1]);
export const goals = Object.freeze([starts[1], starts[0]]);

export const fixedBushes = Object.freeze([
  9, 18, 20, 21, 29, 34, 45, 49, 50, 53, 54, 58, 69, 74, 75, 83, 85, 94,
]);

export const isPoint = (point) => Number.isInteger(point) && point >= 0 && point < pointCount;

export function neighborInDirection(point, dx, dy) {
  const x = (point % columns) + dx;
  const y = Math.floor(point / columns) + dy;
  return x >= 0 && x < columns && y >= 0 && y < rows ? y * columns + x : null;
}

export function neighbors(point, bushes) {
  return [
    neighborInDirection(point, 0, -1),
    neighborInDirection(point, 1, 0),
    neighborInDirection(point, 0, 1),
    neighborInDirection(point, -1, 0),
  ].filter((neighbor) => neighbor !== null && !bushes.includes(neighbor));
}

export function distancesFrom(point, bushes) {
  const queue = [point];
  const distances = new Map([[point, 0]]);
  for (let index = 0; index < queue.length; index++) {
    for (const next of neighbors(queue[index], bushes)) {
      if (distances.has(next)) continue;
      distances.set(next, distances.get(queue[index]) + 1);
      queue.push(next);
    }
  }
  return distances;
}

export function validBoard(bushes) {
  return (
    Array.isArray(bushes) &&
    bushes.every(isPoint) &&
    new Set(bushes).size === bushes.length &&
    starts.every((point) => !bushes.includes(point) && neighbors(point, bushes).length === 2) &&
    distancesFrom(starts[0], bushes).size === pointCount - bushes.length
  );
}
