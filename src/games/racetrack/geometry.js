export const difference = ([x, y], [otherX, otherY]) => [x - otherX, y - otherY];
export const samePoint = ([x, y], [otherX, otherY]) => x === otherX && y === otherY;
const dot = ([x, y], [otherX, otherY]) => x * otherX + y * otherY;
const cross = ([x, y], [otherX, otherY]) => x * otherY - y * otherX;
const side = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);

function withinBounds([ax, ay], [bx, by], [x, y]) {
  return (
    x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by)
  );
}

function onSegment(a, b, point) {
  return side(a, b, point) === 0 && withinBounds(a, b, point);
}

function intersects(a, b, c, d) {
  const abc = side(a, b, c);
  const abd = side(a, b, d);
  const cda = side(c, d, a);
  const cdb = side(c, d, b);
  return (
    (abc * abd < 0 && cda * cdb < 0) ||
    (abc === 0 && withinBounds(a, b, c)) ||
    (abd === 0 && withinBounds(a, b, d)) ||
    (cda === 0 && withinBounds(c, d, a)) ||
    (cdb === 0 && withinBounds(c, d, b))
  );
}

function edges(polygon) {
  return polygon.map((start, index) => [start, polygon[(index + 1) % polygon.length]]);
}

function inside(point, polygonEdges) {
  const [x, y] = point;
  return polygonEdges.reduce(
    (within, [[ax, ay], [bx, by]]) =>
      ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay) ? !within : within,
    false,
  );
}

export function trackClearance(track) {
  const outer = edges(track.outer);
  const inner = edges(track.inner);
  const walls = [...outer, ...inner].map(([a, b]) => ({
    a,
    b,
    left: Math.min(a[0], b[0]),
    right: Math.max(a[0], b[0]),
    top: Math.min(a[1], b[1]),
    bottom: Math.max(a[1], b[1]),
  }));
  return (from, to) => {
    if (!inside(from, outer) || inside(from, inner)) return false;
    const left = Math.min(from[0], to[0]);
    const right = Math.max(from[0], to[0]);
    const top = Math.min(from[1], to[1]);
    const bottom = Math.max(from[1], to[1]);
    return !walls.some(
      (wall) =>
        right >= wall.left &&
        left <= wall.right &&
        bottom >= wall.top &&
        top <= wall.bottom &&
        intersects(from, to, wall.a, wall.b),
    );
  };
}

export function staysOnTrack(track, from, to) {
  return trackClearance(track)(from, to);
}

export function containsRegion(polygon, region) {
  const boundary = edges(polygon);
  return (
    inside(region[0], boundary) &&
    !edges(region).some(([a, b]) => boundary.some(([c, d]) => intersects(a, b, c, d)))
  );
}

const finishProjection = ({ line, forward }, point) => dot(difference(point, line[0]), forward);

export function finishCrossing(finish, from, to) {
  const [a, b] = finish.line;
  // Points on the line belong to the forward side so consecutive moves count it once.
  const fromForward = finishProjection(finish, from) >= 0;
  const toForward = finishProjection(finish, to) >= 0;
  if (fromForward === toForward || !intersects(from, to, a, b)) return 0;
  return toForward ? 1 : -1;
}

export function finishDistance(finish, point) {
  return finishProjection(finish, point) / Math.hypot(...finish.forward);
}

function simpleWall(wall) {
  const area = wall.reduce((sum, [a, b]) => sum + cross(a, b), 0);
  if (area === 0) return false;

  return wall.every(([a, b], index) => {
    const [, c] = wall[(index + 1) % wall.length];
    // Consecutive edges can share a vertex or continue straight, but cannot double back.
    if (samePoint(a, b) || onSegment(a, b, c) || onSegment(b, c, a)) return false;
    const end = index === 0 ? wall.length - 1 : wall.length;
    for (let next = index + 2; next < end; next += 1) {
      if (intersects(a, b, ...wall[next])) return false;
    }
    return true;
  });
}

function meetsWallAt(endpoint, opposite, wall) {
  const towardOpposite = difference(opposite, endpoint);
  return (
    wall.some(([a, b]) => onSegment(a, b, endpoint)) &&
    wall.every(([a, b]) => {
      if (!intersects(endpoint, opposite, a, b)) return true;
      if (!onSegment(a, b, endpoint)) return false;
      if (side(endpoint, opposite, a) !== 0 || side(endpoint, opposite, b) !== 0) return true;
      return [a, b].every((point) => dot(difference(point, endpoint), towardOpposite) <= 0);
    })
  );
}

export function validTrackGeometry(track) {
  const outer = edges(track.outer);
  const inner = edges(track.inner);
  const [a, b] = track.finish.line;
  const forward = track.finish.forward;
  const directionLength = Math.hypot(...forward);
  return (
    simpleWall(outer) &&
    simpleWall(inner) &&
    inside(track.inner[0], outer) &&
    !outer.some(([outerA, outerB]) =>
      inner.some(([innerA, innerB]) => intersects(outerA, outerB, innerA, innerB)),
    ) &&
    !samePoint(a, b) &&
    directionLength > 0 &&
    directionLength <= Math.hypot(...track.size) &&
    dot(difference(b, a), forward) === 0 &&
    meetsWallAt(a, b, outer) &&
    meetsWallAt(b, a, inner) &&
    !samePoint(...track.starts) &&
    track.starts.every((start) => onSegment(a, b, start) && staysOnTrack(track, start, start))
  );
}
