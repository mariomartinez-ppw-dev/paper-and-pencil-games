export const sproutsSpotCounts = [2, 3];
export const SPROUTS_BOARD = { width: 1000, height: 700 };

const POINT_CLEARANCE = 42;
// Keeps the independent 48 px controls usable even when the board is narrow.
const NEW_SPOT_CLEARANCE = 105;
const ENDPOINT_MEMBERSHIP_TOLERANCE = 12;
const INTERSECTION_TOLERANCE = 7;
const SELF_INTERSECTION_TOLERANCE = 0.5;
const AUTO_PATH_CLEARANCE = 34;
const DETOUR_WAYPOINT_CLEARANCE = 60;
const spotZones = {
  2: [
    { x: 300, y: 350, jitterX: 55, jitterY: 90 },
    { x: 700, y: 350, jitterX: 55, jitterY: 90 },
  ],
  3: [
    { x: 500, y: 205, jitterX: 70, jitterY: 45 },
    { x: 315, y: 495, jitterX: 60, jitterY: 45 },
    { x: 685, y: 495, jitterX: 60, jitterY: 45 },
  ],
};

function randomOffset(random, amount) {
  return (Math.min(1, Math.max(0, Number(random()) || 0)) * 2 - 1) * amount;
}

export function createInitialSpots(count, random = Math.random) {
  if (!sproutsSpotCounts.includes(count)) throw new RangeError('Unsupported Sprouts spot count');
  return spotZones[count].map((zone, index) => ({
    id: index,
    x: Math.round(zone.x + randomOffset(random, zone.jitterX)),
    y: Math.round(zone.y + randomOffset(random, zone.jitterY)),
    degree: 0,
  }));
}

export function distance(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

export function distanceToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const amount = lengthSquared
    ? Math.max(
        0,
        Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared),
      )
    : 0;
  return distance(point, { x: start.x + amount * dx, y: start.y + amount * dy });
}

function orientation(first, second, third) {
  return (second.x - first.x) * (third.y - first.y) - (second.y - first.y) * (third.x - first.x);
}

function segmentsCross(firstStart, firstEnd, secondStart, secondEnd) {
  const a = orientation(firstStart, firstEnd, secondStart);
  const b = orientation(firstStart, firstEnd, secondEnd);
  const c = orientation(secondStart, secondEnd, firstStart);
  const d = orientation(secondStart, secondEnd, firstEnd);
  if (((a > 0 && b < 0) || (a < 0 && b > 0)) && ((c > 0 && d < 0) || (c < 0 && d > 0))) {
    return true;
  }
  return (
    distanceToSegment(firstStart, secondStart, secondEnd) < INTERSECTION_TOLERANCE ||
    distanceToSegment(firstEnd, secondStart, secondEnd) < INTERSECTION_TOLERANCE ||
    distanceToSegment(secondStart, firstStart, firstEnd) < INTERSECTION_TOLERANCE ||
    distanceToSegment(secondEnd, firstStart, firstEnd) < INTERSECTION_TOLERANCE
  );
}

function segmentsIntersect(firstStart, firstEnd, secondStart, secondEnd) {
  const a = orientation(firstStart, firstEnd, secondStart);
  const b = orientation(firstStart, firstEnd, secondEnd);
  const c = orientation(secondStart, secondEnd, firstStart);
  const d = orientation(secondStart, secondEnd, firstEnd);
  if (((a > 0 && b < 0) || (a < 0 && b > 0)) && ((c > 0 && d < 0) || (c < 0 && d > 0))) {
    return true;
  }
  return (
    distanceToSegment(firstStart, secondStart, secondEnd) < SELF_INTERSECTION_TOLERANCE ||
    distanceToSegment(firstEnd, secondStart, secondEnd) < SELF_INTERSECTION_TOLERANCE ||
    distanceToSegment(secondStart, firstStart, firstEnd) < SELF_INTERSECTION_TOLERANCE ||
    distanceToSegment(secondEnd, firstStart, firstEnd) < SELF_INTERSECTION_TOLERANCE
  );
}

function quadratic(start, control, end, steps = 24) {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const amount = index / steps;
    const inverse = 1 - amount;
    return {
      x: inverse * inverse * start.x + 2 * inverse * amount * control.x + amount * amount * end.x,
      y: inverse * inverse * start.y + 2 * inverse * amount * control.y + amount * amount * end.y,
    };
  });
}

function organic(points, seed, strength = 5) {
  if (points.length < 3) return points;
  const phase = ((seed % 17) / 17) * Math.PI * 2;
  return points.map((point, index) => {
    if (!index || index === points.length - 1) return { ...point };
    const previous = points[index - 1];
    const next = points[index + 1];
    const length = Math.hypot(next.x - previous.x, next.y - previous.y) || 1;
    const amount = index / (points.length - 1);
    const offset =
      Math.sin(amount * Math.PI) *
      (Math.sin(amount * Math.PI * 3 + phase) * strength +
        Math.sin(amount * Math.PI * 7 + phase * 0.7) * strength * 0.28);
    return {
      x: point.x - ((next.y - previous.y) / length) * offset,
      y: point.y + ((next.x - previous.x) / length) * offset,
    };
  });
}

function smoothPath(anchors, steps = 12) {
  const result = [];
  for (let segment = 0; segment < anchors.length - 1; segment += 1) {
    const first = anchors[Math.max(0, segment - 1)];
    const start = anchors[segment];
    const end = anchors[segment + 1];
    const last = anchors[Math.min(anchors.length - 1, segment + 2)];
    for (let step = segment ? 1 : 0; step <= steps; step += 1) {
      const amount = step / steps;
      const squared = amount * amount;
      const cubed = squared * amount;
      result.push({
        x:
          0.5 *
          (2 * start.x +
            (-first.x + end.x) * amount +
            (2 * first.x - 5 * start.x + 4 * end.x - last.x) * squared +
            (-first.x + 3 * start.x - 3 * end.x + last.x) * cubed),
        y:
          0.5 *
          (2 * start.y +
            (-first.y + end.y) * amount +
            (2 * first.y - 5 * start.y + 4 * end.y - last.y) * squared +
            (-first.y + 3 * start.y - 3 * end.y + last.y) * cubed),
      });
    }
  }
  return result;
}

function corridorPaths(start, end, seed) {
  const horizontalInsets = [110, 190, 510, 590];
  const verticalInsets = [110, 190, 810, 890];
  const paths = [
    ...horizontalInsets.map((y) => [start, { x: start.x, y }, { x: end.x, y }, end]),
    ...verticalInsets.map((x) => [start, { x, y: start.y }, { x, y: end.y }, end]),
  ];
  return paths.map((anchors, index) =>
    organic(
      smoothPath(
        anchors.filter(
          (point, pointIndex) => !pointIndex || distance(point, anchors[pointIndex - 1]) >= 5,
        ),
      ),
      seed + index,
      4,
    ),
  );
}

function loop(spot, radius, angle, seed) {
  const steps = 40;
  const crossRadius = radius * (0.78 + (seed % 4) * 0.035);
  const center = {
    x: spot.x + Math.cos(angle) * radius,
    y: spot.y + Math.sin(angle) * radius,
  };
  return Array.from({ length: steps + 1 }, (_, index) => {
    if (!index || index === steps) return { x: spot.x, y: spot.y };
    const amount = index / steps;
    const radians = Math.PI + amount * Math.PI * 2;
    const along =
      Math.cos(radians) * radius +
      Math.sin(amount * Math.PI) * Math.sin(radians * 2 + seed * 0.61 + 0.8) * radius * 0.09;
    const across =
      Math.sin(radians) * crossRadius +
      Math.sin(amount * Math.PI) * Math.sin(radians * 3 + seed * 0.73 + 1.25) * radius * 0.075;
    return {
      x: center.x + Math.cos(angle) * along - Math.sin(angle) * across,
      y: center.y + Math.sin(angle) * along + Math.cos(angle) * across,
    };
  });
}

function simplify(points) {
  if (!Array.isArray(points)) return [];
  const clean = points
    .filter((point) => Number.isFinite(point?.x) && Number.isFinite(point?.y))
    .map((point) => ({ x: Number(point.x), y: Number(point.y) }));
  if (clean.length < 2) return clean;
  return clean.filter(
    (point, index) =>
      !index || distance(point, clean[index - 1]) >= 5 || index === clean.length - 1,
  );
}

function pointAtHalfLength(points) {
  const lengths = points.slice(1).map((point, index) => distance(points[index], point));
  const half = lengths.reduce((sum, length) => sum + length, 0) / 2;
  let travelled = 0;
  for (let index = 0; index < lengths.length; index += 1) {
    if (travelled + lengths[index] >= half) {
      const amount = lengths[index] ? (half - travelled) / lengths[index] : 0;
      return {
        x: points[index].x + (points[index + 1].x - points[index].x) * amount,
        y: points[index].y + (points[index + 1].y - points[index].y) * amount,
      };
    }
    travelled += lengths[index];
  }
  return { ...points.at(-1) };
}

function segmentPairs(points) {
  return points.slice(1).map((point, index) => [points[index], point]);
}

function distanceBetweenSegments(first, second) {
  return Math.min(
    distanceToSegment(first[0], ...second),
    distanceToSegment(first[1], ...second),
    distanceToSegment(second[0], ...first),
    distanceToSegment(second[1], ...first),
  );
}

function segmentPartsOutsideCircle(segment, center, radius) {
  const [start, end] = segment;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const offsetX = start.x - center.x;
  const offsetY = start.y - center.y;
  const a = dx * dx + dy * dy;
  if (!a) return distance(start, center) >= radius ? [segment] : [];

  const b = 2 * (offsetX * dx + offsetY * dy);
  const c = offsetX * offsetX + offsetY * offsetY - radius * radius;
  const discriminant = b * b - 4 * a * c;
  const cuts = [0, 1];
  if (discriminant >= 0) {
    const root = Math.sqrt(discriminant);
    for (const amount of [(-b - root) / (2 * a), (-b + root) / (2 * a)]) {
      if (amount > 0 && amount < 1) cuts.push(amount);
    }
  }
  cuts.sort((first, second) => first - second);

  const pointAt = (amount) => ({ x: start.x + dx * amount, y: start.y + dy * amount });
  const parts = [];
  for (let index = 0; index < cuts.length - 1; index += 1) {
    const first = cuts[index];
    const second = cuts[index + 1];
    if (second - first < 0.0001 || distance(pointAt((first + second) / 2), center) < radius) {
      continue;
    }
    parts.push([pointAt(first), pointAt(second)]);
  }
  return parts;
}

function segmentPartsOutsideEndpointJoins(proposed, existing, endpoints) {
  const joins = endpoints.filter(
    (spot) =>
      distanceToSegment(spot, ...proposed) < ENDPOINT_MEMBERSHIP_TOLERANCE &&
      distanceToSegment(spot, ...existing) < ENDPOINT_MEMBERSHIP_TOLERANCE,
  );
  let proposedParts = [proposed];
  let existingParts = [existing];
  for (const spot of joins) {
    proposedParts = proposedParts.flatMap((part) =>
      segmentPartsOutsideCircle(part, spot, ENDPOINT_MEMBERSHIP_TOLERANCE),
    );
    existingParts = existingParts.flatMap((part) =>
      segmentPartsOutsideCircle(part, spot, ENDPOINT_MEMBERSHIP_TOLERANCE),
    );
  }
  return { proposedParts, existingParts };
}

function segmentsCrossOutsideEndpointJoins(proposed, existing, endpoints) {
  if (!segmentsCross(...proposed, ...existing)) return false;
  const { proposedParts, existingParts } = segmentPartsOutsideEndpointJoins(
    proposed,
    existing,
    endpoints,
  );
  return proposedParts.some((first) =>
    existingParts.some((second) => segmentsCross(...first, ...second)),
  );
}

function pathClearance(points, curves, endpoints) {
  let clearance = Number.POSITIVE_INFINITY;
  for (const proposed of segmentPairs(points)) {
    for (const curve of curves) {
      for (const existing of segmentPairs(curve.points)) {
        const { proposedParts, existingParts } = segmentPartsOutsideEndpointJoins(
          proposed,
          existing,
          endpoints,
        );
        for (const first of proposedParts) {
          for (const second of existingParts) {
            clearance = Math.min(clearance, distanceBetweenSegments(first, second));
          }
        }
      }
    }
  }
  return clearance;
}

function pathMetrics(points, curves, endpoints) {
  const segments = segmentPairs(points);
  const length = segments.reduce((sum, [start, end]) => sum + distance(start, end), 0);
  const chord = [points[0], points.at(-1)];
  const chordLength = distance(...chord);
  const deviation = points.reduce(
    (largest, point) => Math.max(largest, distanceToSegment(point, ...chord)),
    0,
  );
  const turning = segments.slice(1).reduce((sum, [start, end], index) => {
    const previous = segments[index];
    const firstAngle = Math.atan2(previous[1].y - previous[0].y, previous[1].x - previous[0].x);
    const secondAngle = Math.atan2(end.y - start.y, end.x - start.x);
    const difference = Math.atan2(
      Math.sin(secondAngle - firstAngle),
      Math.cos(secondAngle - firstAngle),
    );
    return sum + Math.abs(difference);
  }, 0);
  return {
    length,
    deviation,
    turning,
    clearance: pathClearance(points, curves, endpoints),
    naturalCurve: deviation >= Math.min(12, chordLength * 0.08),
  };
}

function comparePaths(first, second) {
  const firstHasRoom = first.metrics.clearance >= AUTO_PATH_CLEARANCE;
  const secondHasRoom = second.metrics.clearance >= AUTO_PATH_CLEARANCE;
  if (firstHasRoom !== secondHasRoom) return firstHasRoom ? -1 : 1;
  if (!firstHasRoom && Math.abs(first.metrics.clearance - second.metrics.clearance) > 1) {
    return second.metrics.clearance - first.metrics.clearance;
  }
  if (first.metrics.naturalCurve !== second.metrics.naturalCurve) {
    return first.metrics.naturalCurve ? -1 : 1;
  }
  if (Math.abs(first.metrics.length - second.metrics.length) > 1) {
    return first.metrics.length - second.metrics.length;
  }
  if (
    first.metrics.clearance !== second.metrics.clearance &&
    Math.abs(first.metrics.clearance - second.metrics.clearance) > 1
  ) {
    return second.metrics.clearance - first.metrics.clearance;
  }
  if (Math.abs(first.metrics.deviation - second.metrics.deviation) > 1) {
    return first.metrics.deviation - second.metrics.deviation;
  }
  if (Math.abs(first.metrics.turning - second.metrics.turning) > 0.01) {
    return first.metrics.turning - second.metrics.turning;
  }
  return first.index - second.index;
}

export function pathData(points) {
  if (!points.length) return '';
  return `M${points.map((point) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' L')}`;
}

function validPoint(point) {
  return (
    Number.isFinite(point?.x) &&
    Number.isFinite(point?.y) &&
    point.x >= 70 &&
    point.x <= 930 &&
    point.y >= 70 &&
    point.y <= 630
  );
}

export class SproutsGeometry {
  spot(id) {
    return this.spots.find((spot) => spot.id === id);
  }

  available(id, amount = 1) {
    const spot = this.spot(id);
    return Boolean(spot && spot.degree + amount <= 3);
  }

  validatePath(startId, endId, rawPoints) {
    const start = this.spot(startId);
    const end = this.spot(endId);
    const sameSpot = startId === endId;
    if (
      this.done ||
      !start ||
      !end ||
      !this.available(startId, sameSpot ? 2 : 1) ||
      (!sameSpot && !this.available(endId))
    ) {
      return { valid: false, reason: 'capacity' };
    }
    let points = simplify(rawPoints);
    if (points.length < 3) return { valid: false, reason: 'shape' };
    points = [{ x: start.x, y: start.y }, ...points.slice(1, -1), { x: end.x, y: end.y }];
    const totalLength = segmentPairs(points).reduce(
      (sum, [first, second]) => sum + distance(first, second),
      0,
    );
    if (totalLength < (sameSpot ? 170 : 110)) return { valid: false, reason: 'shape' };
    if (points.some((point) => !validPoint(point))) return { valid: false, reason: 'bounds' };

    const proposedSegments = segmentPairs(points);
    for (let first = 0; first < proposedSegments.length; first += 1) {
      for (let second = first + 2; second < proposedSegments.length; second += 1) {
        if (first === 0 && second === proposedSegments.length - 1 && sameSpot) continue;
        if (segmentsIntersect(...proposedSegments[first], ...proposedSegments[second])) {
          return { valid: false, reason: 'crossing' };
        }
      }
    }

    for (const spot of this.spots) {
      if (spot.id === startId || spot.id === endId) continue;
      if (
        proposedSegments.some(
          ([first, second]) => distanceToSegment(spot, first, second) < POINT_CLEARANCE,
        )
      ) {
        return { valid: false, reason: 'spot' };
      }
    }

    for (const curve of this.curves) {
      for (const proposed of proposedSegments) {
        for (const existing of segmentPairs(curve.points)) {
          if (segmentsCrossOutsideEndpointJoins(proposed, existing, [start, end])) {
            return { valid: false, reason: 'crossing' };
          }
        }
      }
    }

    const newSpot = pointAtHalfLength(points);
    if (
      this.spots.some(
        (spot) =>
          spot.id !== startId && spot.id !== endId && distance(spot, newSpot) < NEW_SPOT_CLEARANCE,
      ) ||
      distance(newSpot, start) < NEW_SPOT_CLEARANCE ||
      distance(newSpot, end) < NEW_SPOT_CLEARANCE
    ) {
      return { valid: false, reason: 'new-spot' };
    }
    return { valid: true, points, newSpot };
  }

  candidatePaths(startId, endId) {
    const start = this.spot(startId);
    const end = this.spot(endId);
    if (!start || !end) return [];
    if (startId === endId) {
      return [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2, Math.PI / 4, (Math.PI * 5) / 4].flatMap(
        (angle, angleIndex) =>
          [78, 112, 150].map((radius, radiusIndex) =>
            loop(
              start,
              radius,
              angle,
              startId * 13 + angleIndex * 5 + radiusIndex + this.curves.length,
            ),
          ),
      );
    }
    const reverse = startId > endId;
    const canonicalStart = reverse ? end : start;
    const canonicalEnd = reverse ? start : end;
    const dx = canonicalEnd.x - canonicalStart.x;
    const dy = canonicalEnd.y - canonicalStart.y;
    const length = Math.hypot(dx, dy);
    const normal = { x: -dy / length, y: dx / length };
    const seed =
      Math.min(startId, endId) * 31 + Math.max(startId, endId) * 17 + this.curves.length * 11;
    const arcs = [0.2, -0.2, 0.38, -0.38, 0.58, -0.58, 0.8, -0.8, 0].map((amount, index) =>
      organic(
        quadratic(
          canonicalStart,
          {
            x: (canonicalStart.x + canonicalEnd.x) / 2 + normal.x * length * amount,
            y: (canonicalStart.y + canonicalEnd.y) / 2 + normal.y * length * amount,
          },
          canonicalEnd,
        ),
        seed + index,
      ),
    );
    const waypoints = [
      { x: 90, y: 90 },
      { x: 500, y: 90 },
      { x: 910, y: 90 },
      { x: 90, y: 350 },
      { x: 500, y: 350 },
      { x: 910, y: 350 },
      { x: 90, y: 610 },
      { x: 500, y: 610 },
      { x: 910, y: 610 },
    ];
    const detours = waypoints
      .filter(
        (waypoint) =>
          distanceToSegment(waypoint, canonicalStart, canonicalEnd) >= DETOUR_WAYPOINT_CLEARANCE,
      )
      .map((waypoint, index) =>
        organic(smoothPath([canonicalStart, waypoint, canonicalEnd]), seed + 20 + index, 4),
      );
    const perimeterDetours = [
      [canonicalStart, { x: 90, y: 90 }, { x: 910, y: 90 }, canonicalEnd],
      [canonicalStart, { x: 910, y: 90 }, { x: 910, y: 610 }, canonicalEnd],
      [canonicalStart, { x: 910, y: 610 }, { x: 90, y: 610 }, canonicalEnd],
      [canonicalStart, { x: 90, y: 610 }, { x: 90, y: 90 }, canonicalEnd],
    ];
    const curvedPerimeterDetours = perimeterDetours.map((anchors, index) =>
      organic(smoothPath(anchors), seed + 40 + index, 4),
    );
    const orderedCorridorDetours = corridorPaths(canonicalStart, canonicalEnd, seed + 50);
    const candidates = [...arcs, ...detours, ...orderedCorridorDetours, ...curvedPerimeterDetours];
    return reverse ? candidates.map((points) => [...points].reverse()) : candidates;
  }

  findPath(startId, endId) {
    if (startId === endId) {
      return (
        this.candidatePaths(startId, endId).find(
          (points) => this.validatePath(startId, endId, points).valid,
        ) ?? null
      );
    }
    const start = this.spot(startId);
    const end = this.spot(endId);
    const candidates = this.candidatePaths(startId, endId)
      .map((points, index) => ({
        points,
        index,
        metrics: pathMetrics(points, this.curves, [start, end]),
      }))
      .filter(({ points }) => this.validatePath(startId, endId, points).valid)
      .sort(comparePaths);
    return candidates[0]?.points ?? null;
  }

  prepareMove(startId, endId, rawPoints = null) {
    const points = rawPoints ?? this.findPath(startId, endId);
    if (!points) return { valid: false, reason: 'no-path' };
    return this.validatePath(startId, endId, points);
  }

  hasLegalMove() {
    const available = this.spots.filter((spot) => spot.degree < 3);
    for (let first = 0; first < available.length; first += 1) {
      for (let second = first; second < available.length; second += 1) {
        if (this.findPath(available[first].id, available[second].id)) return true;
      }
    }
    return false;
  }
}

export default class SproutsGame extends SproutsGeometry {
  constructor(spotCount, players, random = Math.random) {
    super();
    if (!sproutsSpotCounts.includes(spotCount)) {
      throw new RangeError('Unsupported Sprouts spot count');
    }
    this.spotCount = spotCount;
    this.players = players;
    this.date = new Date().toISOString();
    this.first = random() < 0.5 ? 0 : 1;
    this.turn = this.first;
    this.spots = createInitialSpots(spotCount, random);
    this.initialSpots = this.spots.map((spot) => ({ ...spot }));
    this.curves = [];
    this.moves = [];
    this.lastMove = null;
    this.winner = null;
    this.done = false;
  }

  play(startId, endId, rawPoints = null) {
    const validation = this.prepareMove(startId, endId, rawPoints);
    if (!validation.valid) return null;
    const player = this.turn;
    const start = this.spot(startId);
    const end = this.spot(endId);
    start.degree += 1;
    end.degree += 1;
    const newSpot = {
      id: Math.max(-1, ...this.spots.map((spot) => spot.id)) + 1,
      x: Math.round(validation.newSpot.x),
      y: Math.round(validation.newSpot.y),
      degree: 2,
    };
    this.spots.push(newSpot);
    const curve = {
      id: this.curves.length,
      startId,
      endId,
      newSpotId: newSpot.id,
      player,
      points: validation.points.map((point) => ({
        x: Math.round(point.x * 10) / 10,
        y: Math.round(point.y * 10) / 10,
      })),
    };
    this.curves.push(curve);
    if (Array.isArray(this.moves)) {
      this.moves.push({
        startId,
        endId,
        points: curve.points.map((point) => ({ ...point })),
      });
    }
    this.lastMove = curve.id;
    this.turn = 1 - player;
    if (!this.hasLegalMove()) {
      this.done = true;
      this.winner = player;
      this.turn = player;
    }
    return { player, curve, newSpot, done: this.done, winner: this.winner };
  }

  restart() {
    this.spots = this.initialSpots.map((spot) => ({ ...spot, degree: 0 }));
    this.curves = [];
    this.moves = [];
    this.turn = this.first;
    this.lastMove = null;
    this.winner = null;
    this.done = false;
  }
}

export function hydrateGeometry(value, game) {
  if (
    !value ||
    !sproutsSpotCounts.includes(value.spotCount) ||
    !Array.isArray(value.players) ||
    !Array.isArray(value.spots) ||
    value.spots.length < value.spotCount ||
    !value.spots.every(
      (spot) =>
        Number.isInteger(spot.id) &&
        validPoint(spot) &&
        Number.isInteger(spot.degree) &&
        spot.degree >= 0 &&
        spot.degree <= 3,
    ) ||
    !Array.isArray(value.curves) ||
    !value.curves.every(
      (curve) =>
        Array.isArray(curve.points) && curve.points.length >= 3 && curve.points.every(validPoint),
    )
  ) {
    return null;
  }
  Object.assign(game, value);
  game.players = value.players.map((player) => ({ ...player }));
  game.spots = value.spots.map((spot) => ({ ...spot }));
  game.initialSpots = (
    Array.isArray(value.initialSpots) ? value.initialSpots : value.spots.slice(0, value.spotCount)
  ).map((spot) => ({ ...spot, degree: 0 }));
  game.curves = value.curves.map((curve) => ({
    ...curve,
    points: curve.points.map((point) => ({ ...point })),
  }));
  const validMoves =
    Array.isArray(value.moves) &&
    value.moves.every(
      (move) =>
        Number.isInteger(move?.startId) &&
        Number.isInteger(move?.endId) &&
        Array.isArray(move?.points) &&
        move.points.length >= 3 &&
        move.points.every(validPoint),
    );
  game.moves = validMoves
    ? value.moves.map((move) => ({
        startId: move.startId,
        endId: move.endId,
        points: move.points.map((point) => ({ ...point })),
      }))
    : null;
  return game;
}
