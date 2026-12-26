import { trackDestinations } from '../Game.js';
import { difference, finishCrossing, trackClearance } from '../geometry.js';

export function trackGrid(track) {
  const columns = track.size[0] + 1;
  const rows = track.size[1] + 1;
  const count = columns * rows;
  const pointId = ([x, y]) => y * columns + x;
  const points = Array.from({ length: count }, (_, id) => [id % columns, Math.floor(id / columns)]);
  const clear = trackClearance(track);
  const mask = points.map((point) => clear(point, point));
  return { columns, rows, pointId, points, mask, clear };
}

export function minimumLapTurns(track, grid = trackGrid(track), turnLimit = Infinity) {
  const { columns, rows, pointId, points, mask, clear } = grid;
  const count = points.length;
  const segments = new Int8Array(count * count);
  const velocityRows = 2 * rows - 1;
  const velocities = (2 * columns - 1) * velocityRows;
  const stateId = (position, [dx, dy]) =>
    position * velocities + (dx + columns - 1) * velocityRows + dy + rows - 1;
  const transitions = new Map();

  function buildTransitions(position, velocity) {
    const from = points[position];
    const destinations = trackDestinations(from, velocity, (a, b) => {
      const [x, y] = b;
      if (x < 0 || x >= columns || y < 0 || y >= rows) return false;
      const target = pointId(b);
      if (!mask[target]) return false;
      const key = position * count + target;
      if (!segments[key]) {
        segments[key] = segments[target * count + position] = clear(a, b) ? 1 : -1;
      }
      return segments[key] === 1;
    });
    // A car with no legal destination loses a turn and goes back to zero velocity.
    if (!destinations.length) return [{ position, velocity: [0, 0], crossing: 0 }];
    return destinations.map((point) => ({
      position: pointId(point),
      velocity: difference(point, from),
      crossing: finishCrossing(track.finish, from, point),
    }));
  }

  function solve(start) {
    const position = pointId(start);
    const initial = { position, velocity: [0, 0], laps: 0 };
    const bestLaps = new Map([[stateId(position, initial.velocity), 0]]);
    let layer = [initial];

    for (let turn = 1; layer.length && turn <= turnLimit; turn += 1) {
      const nextLayer = [];
      for (const state of layer) {
        const key = stateId(state.position, state.velocity);
        if (!transitions.has(key)) {
          transitions.set(key, buildTransitions(state.position, state.velocity));
        }
        for (const next of transitions.get(key)) {
          const laps = state.laps + next.crossing;
          if (laps === 1) return turn;
          const nextKey = stateId(next.position, next.velocity);
          // Reaching the same position and velocity earlier with at least as much lap
          // progress can finish in no more turns than following this branch.
          if ((bestLaps.get(nextKey) ?? -Infinity) >= laps) continue;
          bestLaps.set(nextKey, laps);
          nextLayer.push({ position: next.position, velocity: next.velocity, laps });
        }
      }
      layer = nextLayer;
    }
    return null;
  }

  return track.starts.map(solve);
}
