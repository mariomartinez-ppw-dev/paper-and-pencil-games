import { containsRegion } from '../geometry.js';

const walls = (polygon) =>
  polygon.map((point, index) => [point, polygon[(index + 1) % polygon.length]]);

// The board's two rotated message areas occupy x≈4.25–10.14 and y≈5.39–18.08.
const noteArea = [
  [4.1875, 5.3125],
  [10.1875, 5.3125],
  [10.1875, 18.125],
  [4.1875, 18.125],
];

export const fitsMessages = (track) => containsRegion(track.inner, noteArea);

function distanceSquared([x, y], [[ax, ay], [bx, by]]) {
  const dx = bx - ax;
  const dy = by - ay;
  const position = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return (x - ax - position * dx) ** 2 + (y - ay - position * dy) ** 2;
}

export function narrowShare(track) {
  const contours = [walls(track.outer), walls(track.inner)];
  let length = 0;
  let narrow = 0;
  for (const [index, wall] of contours.entries()) {
    const opposite = contours[1 - index];
    for (const [[ax, ay], [bx, by]] of wall) {
      const span = Math.hypot(bx - ax, by - ay);
      const samples = Math.ceil(4 * span);
      for (let step = 0; step < samples; step += 1) {
        const position = (step + 0.5) / samples;
        const point = [ax + (bx - ax) * position, ay + (by - ay) * position];
        if (opposite.some((segment) => distanceSquared(point, segment) <= 9)) {
          narrow += span / samples;
        }
      }
      length += span;
    }
  }
  return (100 * narrow) / length;
}

export function maskDistance(a, b) {
  let union = 0;
  let different = 0;
  const passable = (grid, x, y) =>
    x < grid.columns && y < grid.rows && grid.mask[y * grid.columns + x];
  for (let y = 0; y < Math.max(a.rows, b.rows); y += 1) {
    for (let x = 0; x < Math.max(a.columns, b.columns); x += 1) {
      const first = passable(a, x, y);
      const second = passable(b, x, y);
      union += Number(first || second);
      different += Number(first !== second);
    }
  }
  return union ? (100 * different) / union : 0;
}

export function technicalFeatures(variants) {
  return variants.filter((variant) =>
    [
      'elbow',
      'sharp',
      'narrow',
      'narrowLate',
      'narrowLong',
      'chicane',
      'chicaneReverse',
      'gateNarrow',
    ].includes(variant),
  ).length;
}
