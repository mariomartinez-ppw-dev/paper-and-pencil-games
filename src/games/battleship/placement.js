import { cellsTouch, isCell, validateFleet } from './fleet.js';

export function restorePlacementDraft(game, value) {
  if (game?.phase !== 'placement' || !value) return null;
  const player = game.boards[0].fleet ? 1 : 0;
  if (value.player !== player || !validateFleet(game.options.size, value.fleet)) return null;
  return { player, fleet: value.fleet.map(({ id, cells }) => ({ id, cells: cells.slice() })) };
}

export function cellPosition(size, cell) {
  return { row: Math.floor(cell / size), column: cell % size };
}

export function previewDraftShip(size, fleet, shipId, { row, column, rotate = false }) {
  const ship = fleet.find(({ id }) => id === shipId);
  if (!ship || !Number.isInteger(row) || !Number.isInteger(column)) return null;

  const start = cellPosition(size, Math.min(...ship.cells));
  const horizontal = start.row === cellPosition(size, Math.max(...ship.cells)).row;
  const alongRow = rotate ? !horizontal : horizontal;
  const cells = [];
  for (let offset = 0; offset < ship.cells.length; offset++) {
    const nextRow = row + (alongRow ? 0 : offset);
    const nextColumn = column + (alongRow ? offset : 0);
    if (nextColumn < 0 || nextColumn >= size) continue;
    const cell = nextRow * size + nextColumn;
    if (isCell(size, cell)) cells.push(cell);
  }

  const conflicts = new Set(cells.length === ship.cells.length ? [] : cells);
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
    valid: cells.length === ship.cells.length && conflicts.size === 0,
  };
}
