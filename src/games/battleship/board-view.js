import { pencilStrokeAttributes } from '../../game/stroke.js';

const shipProfiles = {
  carrier: {
    hull: 'M4 6Q37 4 78 6L97 10 90 24Q62 29 8 28L4 23Z',
    deck: 'M10 11L79 10 89 13M10 22L51 21 69 13M15 17l15-1m10 0 13-1',
    cabin: 'M52 21L69 19 70 25 51 26Z',
  },
  battleship: {
    hull: 'M4 8Q27 5 69 7Q86 8 96 17Q85 26 66 27L8 26Q4 21 4 8Z',
    deck: 'M12 12l15-1m-15 11 15 1M72 12Q81 13 87 17M71 22l10-2',
    cabin: 'M33 12L44 11 44 8 56 8 56 11 65 12 66 22 34 23Z M44 14l12-1v6l-12 1Z',
  },
  cruiser: {
    hull: 'M4 10Q28 6 70 8Q86 9 96 16Q87 24 68 26Q26 28 7 24Z',
    deck: 'M12 15l14-2m-13 7 13 1M70 17l14-1',
    cabin: 'M36 12L60 11 68 17 61 23 36 22Z M43 14h13l5 3-5 3-13-1Z',
  },
  submarine: {
    hull: 'M4 17Q12 9 35 9L73 9Q88 9 97 16Q90 24 74 26L32 25Q12 25 4 17Z',
    deck: 'M13 17l13-1m43 1 17 1',
    cabin: 'M40 12L57 12Q66 13 66 17Q65 22 56 23L39 22Q34 17 40 12Z M48 15h9v4h-9Z',
  },
  destroyer: {
    hull: 'M4 10Q35 7 70 9Q87 10 96 16Q87 23 64 25L7 24Z',
    deck: 'M13 16l18-2m39 3 14-2',
    cabin: 'M37 12L56 11 65 17 57 22 37 21Z',
  },
  patrolBoat: {
    hull: 'M5 9L61 8Q81 9 95 16Q86 24 62 26L10 25Q5 22 5 9Z',
    deck: 'M14 15l16-1m-15 6 14 1M69 17l13-1',
    cabin: 'M37 12L58 11 65 18 57 22 36 22Z M43 15l12-1 4 4-16 1Z',
  },
};

export function shipLines(id, sunk = false) {
  const { hull, deck, cabin } = shipProfiles[id];
  return `<path class="battleship-hull" d="${hull}"/>
    <path fill="none" d="${deck}"/>
    <path class="battleship-cabin" d="${cabin}"/>
    ${sunk ? '<path class="battleship-strike" d="M4 4 Q53 20 95 30 M4 30 Q54 18 96 3"/>' : ''}`;
}

function sunkStrokes() {
  const curl = 'M0 15C-6 11-7 5-3 2C1-1 8 1 8 6Q8 10 4 10';
  return `<g fill="none" ${pencilStrokeAttributes}>
    <path class="battleship-sunk-line" data-sunk-stroke="strike" d="M4 17Q49 14 96 18"/>
    <path class="battleship-smoke" data-sunk-stroke="smoke" transform="translate(50 3) scale(.65)" d="${curl}"/>
    <path class="battleship-smoke" data-sunk-stroke="smoke" transform="translate(69 2.5) scale(.65)" d="${curl}"/>
  </g>`;
}

export function shipDrawing(id, horizontal, sunk = false, { onBoard = false } = {}) {
  return `<svg aria-hidden="true" viewBox="0 0 ${horizontal ? '100 34' : '34 100'}" preserveAspectRatio="none">
    <g${horizontal ? '' : ' transform="translate(34 0) rotate(90)"'}>
      ${shipLines(id, sunk && !onBoard)}
      ${sunk && onBoard ? sunkStrokes() : ''}
    </g>
  </svg>`;
}

export function renderShip(
  size,
  { id, cells },
  { selected = false, sunk = false, preview = false, invalid = false } = {},
) {
  const start = Math.min(...cells);
  const horizontal = Math.floor(start / size) === Math.floor(Math.max(...cells) / size);
  const row = Math.floor(start / size) + 2;
  const col = (start % size) + 2;
  const classes = [
    'battleship-ship',
    selected && 'selected',
    sunk && 'sunk',
    preview && 'preview',
    invalid && 'invalid',
  ]
    .filter(Boolean)
    .join(' ');
  return `<span aria-hidden="true" ${preview ? 'data-preview-ship' : 'data-ship'}="${id}" class="${classes}"
    style="grid-area:${row}/${col}/span ${horizontal ? 1 : cells.length}/span ${horizontal ? cells.length : 1}">${shipDrawing(id, horizontal, sunk, { onBoard: true })}</span>`;
}

export function boardCoordinate(size, cell) {
  return `${String.fromCharCode(65 + (cell % size))}${Math.floor(cell / size) + 1}`;
}

export function renderBoard(size, label, renderCell, ships) {
  const coords = Array.from({ length: size }, (_, i) => String.fromCharCode(65 + i));
  const columnLabels = coords
    .map(
      (letter, i) =>
        `<span aria-hidden="true" class="battleship-coordinate" style="grid-area:1/${i + 2}">${letter}</span>`,
    )
    .join('');
  const rowLabels = coords
    .map(
      (_, i) =>
        `<span aria-hidden="true" class="battleship-coordinate row-number" style="grid-area:${i + 2}/1">${i + 1}</span>`,
    )
    .join('');
  const cells = Array.from({ length: size ** 2 }, (_, cell) => {
    const row = Math.floor(cell / size);
    const col = cell % size;
    return renderCell(cell, boardCoordinate(size, cell), `grid-area:${row + 2}/${col + 2}`);
  }).join('');
  return `<div class="battleship-board" role="group" aria-label="${label}" style="--board-size:${size}">
    ${columnLabels}${rowLabels}${cells}${ships}
  </div>`;
}
