import { cellsTouch, validateFleet } from './fleet.js';

export function restorePlacementDraft(game, value) {
  if (game?.phase !== 'placement' || !value) return null;
  const player = game.boards[0].fleet ? 1 : 0;
  if (value.player !== player || !validateFleet(game.options.size, value.fleet)) return null;
  return {
    player,
    fleet: value.fleet.map(({ id, cells }) => ({ id, cells: cells.slice() })),
    changed: value.changed !== false,
  };
}

export function cellPosition(size, cell) {
  return { row: Math.floor(cell / size), column: cell % size };
}

export function blockedPlacementCells(size, fleet, shipId) {
  const occupied = fleet.filter(({ id }) => id !== shipId).flatMap(({ cells }) => cells);
  return Array.from({ length: size ** 2 }, (_, cell) => cell).filter((cell) =>
    occupied.some((other) => cellsTouch(size, cell, other)),
  );
}

export function previewDraftShip(
  size,
  fleet,
  shipId,
  { row, column, rotate = false, rotateAround },
) {
  const ship = fleet.find(({ id }) => id === shipId);
  if (!ship) return null;

  const start = cellPosition(size, Math.min(...ship.cells));
  const horizontal = start.row === cellPosition(size, Math.max(...ship.cells)).row;
  const length = ship.cells.length;
  const rotating = rotate || rotateAround !== undefined;
  if (rotateAround !== undefined) {
    if (!ship.cells.includes(rotateAround)) return null;
    const pivot = cellPosition(size, rotateAround);
    // Clockwise rotation sends right of the pivot down and below the pivot left.
    row = horizontal ? pivot.row - (pivot.column - start.column) : pivot.row;
    column = horizontal ? pivot.column : pivot.column - (length - 1 - (pivot.row - start.row));
  } else if (rotate) {
    ({ row, column } = start);
  }
  if (!Number.isInteger(row) || !Number.isInteger(column)) return null;
  const alongRow = rotating ? !horizontal : horizontal;
  const clamp = (position, max) => Math.max(0, Math.min(position, max));
  const firstRow = clamp(row, size - (alongRow ? 1 : length));
  const firstColumn = clamp(column, size - (alongRow ? length : 1));
  const first = firstRow * size + firstColumn;
  const cells = Array.from({ length }, (_, offset) => first + offset * (alongRow ? 1 : size));

  const conflicts = new Set();
  for (const otherShip of fleet) {
    if (otherShip === ship) continue;
    for (const other of otherShip.cells) {
      for (const cell of cells) {
        if (!cellsTouch(size, cell, other)) continue;
        conflicts.add(cell);
        conflicts.add(other);
      }
    }
  }
  return {
    ship: { id: shipId, cells },
    conflicts: [...conflicts],
    valid: conflicts.size === 0,
  };
}
