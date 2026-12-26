import { samePoint } from '../geometry.js';

export const generatorVersion = 1;

const size = [15, 23];
const unit = 8;

// Side sections use [fraction along the side, outer inset, inner inset].
// Their entry/exit widths are four squares. The west side keeps the gate flat.
const sides = {
  straight: [
    [0, 0, 4],
    [1, 0, 4],
  ],
  wide: [
    [0, 0, 4],
    [0.18, 0, 4],
    [0.36, 0, 4.75],
    [0.69, 0, 4.75],
    [1, 0, 4],
  ],
  sweep: [
    [0, 0, 4],
    [0.19, 0, 4],
    [0.37, 1, 4.75],
    [0.63, 1, 4.75],
    [0.83, 0, 4],
    [1, 0, 4],
  ],
  sweepLate: [
    [0, 0, 4],
    [0.14, 0, 4],
    [0.41, 0, 4.75],
    [0.65, 0.625, 4.75],
    [0.87, 0, 4],
    [1, 0, 4],
  ],
  narrow: [
    [0, 0, 4],
    [0.17, 0, 4],
    [0.36, 0.5, 3.125],
    [0.65, 0.5, 3.125],
    [0.83, 0, 4],
    [1, 0, 4],
  ],
  narrowLate: [
    [0, 0, 4],
    [0.23, 0, 4],
    [0.46, 0.625, 3.375],
    [0.68, 0.625, 3.375],
    [0.88, 0, 4],
    [1, 0, 4],
  ],
  narrowLong: [
    [0, 0, 4],
    [0.14, 0, 3.125],
    [0.28, 0, 2.25],
    [0.72, 0, 2.25],
    [0.86, 0, 3.125],
    [1, 0, 4],
  ],
  chicane: [
    [0, 0, 4],
    [0.12, 0, 4],
    [0.28, 1.625, 4.625],
    [0.45, 1.5, 4.125],
    [0.58, 0, 2.375],
    [0.73, 0, 2.5],
    [0.88, 0.25, 4],
    [1, 0, 4],
  ],
  chicaneReverse: [
    [0, 0, 4],
    [0.12, 0.25, 4],
    [0.27, 0, 2.5],
    [0.42, 0, 2.375],
    [0.55, 1.5, 4.125],
    [0.72, 1.625, 4.625],
    [0.88, 0, 4],
    [1, 0, 4],
  ],
  gateStraight: [
    [0, 0, 4],
    [1, 0, 4],
  ],
  gateSweep: [
    [0, 0, 4],
    [0.16, 0.5, 4],
    [0.27, 0.5, 3.75],
    [0.4, 0, 4],
    [0.65, 0, 4],
    [0.82, 0.5, 4],
    [1, 0, 4],
  ],
  gateNarrow: [
    [0, 0, 4],
    [0.14, 0.375, 3.625],
    [0.26, 0.5, 3],
    [0.4, 0, 4],
    [0.65, 0, 4],
    [0.76, 0.5, 3.25],
    [0.89, 0, 3.125],
    [1, 0, 4],
  ],
};

// Corner walls share entry points [0,0]/[0,4] and exit points [5,6]/[1,6].
// The inner exits leave the same space for notes on all four corners.
const corners = {
  round: [
    [
      [0, 0],
      [2, 0],
      [4, 1],
      [5, 3],
      [5, 6],
    ],
    [
      [0, 4],
      [0.375, 4.25],
      [1, 4.75],
      [1, 6],
    ],
  ],
  sweep: [
    [
      [0, 0],
      [1, 0],
      [3.5, 1.375],
      [4.625, 3],
      [5, 4.5],
      [5, 6],
    ],
    [
      [0, 4],
      [0.375, 4.375],
      [1, 4.75],
      [1, 6],
    ],
  ],
  open: [
    [
      [0, 0],
      [3.25, 0],
      [4.75, 0.875],
      [5, 2.75],
      [5, 6],
    ],
    [
      [0, 4],
      [0.125, 4.375],
      [1, 4.75],
      [1, 6],
    ],
  ],
  elbow: [
    [
      [0, 0],
      [4.125, 0],
      [5, 1],
      [5, 6],
    ],
    [
      [0, 4],
      [1.5, 4],
      [2.25, 4.375],
      [1, 4.75],
      [1, 6],
    ],
  ],
  cut: [
    [
      [0, 0],
      [0.75, 0],
      [2.75, 1.75],
      [4.25, 3.125],
      [5, 4.5],
      [5, 6],
    ],
    [
      [0, 4],
      [0.25, 4.5],
      [1, 4.75],
      [1, 6],
    ],
  ],
  sharp: [
    [
      [0, 0],
      [1, 0],
      [4.625, 2.25],
      [4.625, 4],
      [5, 6],
    ],
    [
      [0, 4],
      [1.625, 4],
      [2, 4.5],
      [1, 4.75],
      [1, 6],
    ],
  ],
};

const mildCorners = ['round', 'sweep', 'open'];
const mildSides = ['straight', 'wide', 'sweep', 'sweepLate'];
const technicalSides = ['narrow', 'narrowLate', 'narrowLong', 'chicane', 'chicaneReverse'];
const pools = {
  flowing: {
    side: [...mildSides, ...mildSides, 'narrow', 'narrowLate', 'chicane'],
    corner: [...mildCorners, ...mildCorners, 'cut', 'elbow'],
    gate: ['gateStraight', 'gateSweep', 'gateNarrow'],
  },
  technical: {
    side: ['straight', 'sweep', ...technicalSides, ...technicalSides],
    corner: [...mildCorners, 'cut', 'elbow', 'sharp', 'elbow', 'sharp'],
    gate: ['gateStraight', 'gateSweep', 'gateNarrow', 'gateNarrow'],
  },
};

const sidePositions = [
  (fraction, inset) => [5 + 5 * fraction, inset],
  (fraction, inset) => [15 - inset, 6 + 11 * fraction],
  (fraction, inset) => [10 - 5 * fraction, 23 - inset],
  (fraction, inset) => [inset, 17 - 11 * fraction],
];
const cornerPositions = [
  ([x, y]) => [10 + x, y],
  ([x, y]) => [10 + x, 23 - y],
  ([x, y]) => [5 - x, 23 - y],
  ([x, y]) => [5 - x, y],
];

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return (value ^ (value >>> 14)) >>> 0;
  };
}

export function buildCandidate(seed, version = generatorVersion) {
  if (version !== generatorVersion || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('Unknown Racetrack generator version or invalid seed');
  }
  const random = seededRandom(seed);
  const pick = (choices) => choices[random() % choices.length];
  const profile = pick(['flowing', 'technical']);
  const pool = pools[profile];
  const variants = [];
  const spans = sidePositions.flatMap((place, index) => {
    const side = pick(index === 3 ? pool.gate : pool.side);
    const corner = pick(pool.corner);
    variants.push(side, corner);
    const sideWalls = [1, 2].map((wall) =>
      sides[side].map((slice) => place(slice[0], slice[wall])),
    );
    const cornerWalls = corners[corner].map((wall) => {
      const points = wall.map(cornerPositions[index]);
      return index % 2 ? points.reverse() : points;
    });
    return [sideWalls, cornerWalls];
  });
  const [outer, inner] = [0, 1].map((wall) =>
    spans.flatMap((span, index) => {
      const points = span[wall];
      if (!samePoint(points.at(-1), spans[(index + 1) % spans.length][wall][0])) {
        throw new Error('Racetrack sections do not share endpoints');
      }
      return points
        .slice(0, -1)
        .map((point) => point.map((value) => Math.round(value * unit) / unit));
    }),
  );
  return {
    profile,
    variants,
    track: {
      id: `track-${version}-${seed}`,
      seed,
      generatorVersion: version,
      size: [...size],
      outer,
      inner,
      starts: [
        [1, 12],
        [3, 12],
      ],
      finish: {
        line: [
          [0, 12],
          [4, 12],
        ],
        forward: [0, pick([-1, 1])],
      },
    },
  };
}
