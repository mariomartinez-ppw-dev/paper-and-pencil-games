const fleets = {
  6: { cruiser: 3, destroyer: 2, patrolBoat: 2 },
  8: { battleship: 4, cruiser: 3, submarine: 3, destroyer: 2 },
  10: { carrier: 5, battleship: 4, cruiser: 3, submarine: 3, destroyer: 2 },
};

export const battleshipSizes = Object.freeze([6, 8, 10]);

/** @typedef {{id: string, cells: number[]}} Ship */

export function fleetSpec(size) {
  if (!battleshipSizes.includes(size)) throw new RangeError('Unsupported Battleship board size');
  return Object.entries(fleets[size]).map(([id, length]) => ({ id, length }));
}

function row(size, cell) {
  return Math.floor(cell / size);
}

export function isCell(size, cell) {
  return Number.isInteger(cell) && cell >= 0 && cell < size * size;
}

export function cellsTouch(size, cell, other) {
  return (
    Math.abs(row(size, cell) - row(size, other)) <= 1 &&
    Math.abs((cell % size) - (other % size)) <= 1
  );
}

function touches(size, cells, otherCells) {
  return cells.some((cell) => otherCells.some((other) => cellsTouch(size, cell, other)));
}

function isStraight(size, cells) {
  const ordered = cells.slice().sort((a, b) => a - b);
  const first = ordered[0];
  const last = ordered.at(-1);
  return (
    (row(size, first) === row(size, last) && ordered.every((cell, i) => cell === first + i)) ||
    ordered.every((cell, i) => cell === first + i * size)
  );
}

/** @param {number} size @param {Ship[]} ships */
export function validateFleet(size, ships) {
  const spec = fleetSpec(size);
  if (!Array.isArray(ships) || ships.length !== spec.length) return false;

  const placed = [];
  for (const { id, length } of spec) {
    const cells = ships.find((ship) => ship?.id === id)?.cells;
    if (
      !Array.isArray(cells) ||
      cells.length !== length ||
      !Array.from(cells).every((cell) => isCell(size, cell)) ||
      !isStraight(size, cells) ||
      touches(size, cells, placed)
    ) {
      return false;
    }
    placed.push(...cells);
  }
  return true;
}

function placements(size, length, random) {
  const candidates = [];
  for (let start = 0; start < size * size; start++) {
    if ((start % size) + length <= size) {
      candidates.push(Array.from({ length }, (_, i) => start + i));
    }
    if (row(size, start) + length <= size) {
      candidates.push(Array.from({ length }, (_, i) => start + i * size));
    }
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  return candidates;
}

/** @returns {Ship[]} */
export function randomFleet(size, random = Math.random) {
  const spec = fleetSpec(size).map(({ id, length }) => ({
    id,
    candidates: placements(size, length, random),
  }));

  function place(index, occupied) {
    if (index === spec.length) return [];
    const { id, candidates } = spec[index];
    for (const cells of candidates) {
      if (touches(size, cells, occupied)) continue;
      const rest = place(index + 1, [...occupied, ...cells]);
      if (rest) return [{ id, cells }, ...rest];
    }
    return null;
  }

  return place(0, []);
}
