import { pencilStrokeAttributes } from '../../game/stroke.js';
import { shipProfile } from './ship-profiles.js';

export const hitStrokes = ['M7 7 Q19 18 33 33', 'M33 7 Q22 18 7 33'];

export function shotMark(result) {
  if (!result) return '';
  if (result === 'miss') {
    return '<svg class="battleship-miss" aria-hidden="true" viewBox="0 0 100 100"><path d="M6 50C4 22 26 4 48 5C73 0 96 20 95 47C100 73 77 94 53 95C26 99 8 77 6 50Z"/></svg>';
  }
  return `<svg class="battleship-hit" aria-hidden="true" viewBox="6 6 28 28" fill="none" ${pencilStrokeAttributes}>${hitStrokes.map((stroke) => `<path data-shot-stroke d="${stroke}"/>`).join('')}</svg>`;
}

const hull =
  'M2 17C2 10 8 6 16 6Q49 5 72 7C82 8 92 13 98 17C89 22 81 26 72 27Q45 29 16 28C7 28 2 24 2 17Z';

function hatchLines(id, length) {
  let seed = 0;
  for (const letter of id) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };

  // Draw in cell proportions so longer ships keep the same hatch angle and density.
  const width = length * 34;
  const lines = [];
  for (let x = width * 0.05; x < width * 0.96; x += 2.8 + random() * 6) {
    const slope = 0.55 + random() * 0.35;
    const start = 5 + random() * 9;
    const end = 21 + random() * 8;
    const opacity = (0.45 + random() * 0.25).toFixed(2);
    lines.push({ x, slope, start, end, opacity });
  }

  // Shuffle stroke styles so gaps and splits stay irregular, even on the shortest hull.
  const order = lines.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const omittedCount = Math.round(lines.length * 0.15);
  const omitted = new Set(order.slice(0, omittedCount));
  const split = new Set(
    order.slice(omittedCount, omittedCount + Math.round((lines.length - omittedCount) * 0.2)),
  );

  return lines
    .map(({ x, slope, start, end, opacity }, index) => {
      if (omitted.has(index)) return '';
      const point = (y) => `${(((x + slope * (17 - y)) * 100) / width).toFixed(2)} ${y.toFixed(2)}`;
      let d = `M${point(start)}L${point(end)}`;
      if (split.has(index)) {
        const mid = start + (end - start) * (0.4 + random() * 0.2);
        const gap = 2 + random();
        d = `M${point(start)}L${point(mid - gap)}M${point(mid + gap)}L${point(end)}`;
      }
      return `<path d="${d}" opacity="${opacity}"/>`;
    })
    .join('');
}

export function shipLines(id, length, { context, sunk = false } = {}) {
  const clipId = `battleship-hatch-${context}-${id}`;
  const marks = Array.from({ length: length - 1 }, (_, index) => {
    const x = (((index + 1) * 100) / length).toFixed(2);
    return `M${x} 13q-.35 3.5 0 8`;
  }).join('');
  return `<g class="battleship-drawing" ${pencilStrokeAttributes}>
    <path class="battleship-hull-fill" d="${hull}"/>
    ${
      context
        ? `<clipPath id="${clipId}"><path d="${hull}"/></clipPath>
    <g class="battleship-hatching" clip-path="url(#${clipId})">${hatchLines(id, length)}</g>`
        : ''
    }
    <path class="battleship-hull" d="${hull}"/>
    <path class="battleship-divisions" d="${marks}"/>
    ${sunk ? '<path class="battleship-strike" d="M4 4 Q53 20 95 30 M4 30 Q54 18 96 3"/>' : ''}
  </g>`;
}

function sunkLine(length, horizontal, impact) {
  const longSide = length * 100;
  const cross = horizontal ? 69 : 31;
  const ends = [14, longSide - 14];
  if (impact <= longSide / 2) ends.reverse();
  const point = (along, across) => (horizontal ? `${along} ${across}` : `${across} ${along}`);
  const paths = ends
    .map((end) => {
      const middle = (impact + end) / 2;
      return `<path d="M${point(impact, cross)}Q${point(middle, cross + 3)} ${point(end, cross)}"/>`;
    })
    .join('');
  return `<svg class="battleship-sunk-line" viewBox="0 0 ${horizontal ? `${longSide} 100` : `100 ${longSide}`}" fill="none" ${pencilStrokeAttributes}>
    <g data-sunk-stroke>${paths}</g>
  </svg>`;
}

export function shipDrawing(id, length, horizontal, { sunk = false, context } = {}) {
  return `<svg aria-hidden="true" viewBox="0 0 ${horizontal ? '100 34' : '34 100'}" preserveAspectRatio="none">
    <g${horizontal ? '' : ' transform="translate(34 0) rotate(90)"'}>
      ${shipLines(id, length, { context, sunk: sunk && !context })}
    </g>
  </svg>`;
}

export function shipOrientation(size, cells) {
  const first = Math.min(...cells);
  const last = Math.max(...cells);
  return Math.floor(first / size) === Math.floor(last / size) ? 'horizontal' : 'vertical';
}

export function renderShip(
  size,
  { id, cells },
  { selected = false, sunkAt, preview = false, invalid = false } = {},
) {
  const start = Math.min(...cells);
  const orientation = shipOrientation(size, cells);
  const horizontal = orientation === 'horizontal';
  const row = Math.floor(start / size) + 2;
  const col = (start % size) + 2;
  const sunk = sunkAt !== undefined;
  const impact = sunk ? ((sunkAt - start) / (horizontal ? 1 : size) + 0.5) * 100 : undefined;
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
    style="grid-area:${row}/${col}/span ${horizontal ? 1 : cells.length}/span ${horizontal ? cells.length : 1}">${shipProfile(id, orientation)}${sunk ? sunkLine(cells.length, horizontal, impact) : ''}</span>`;
}

export function boardCoordinate(size, cell) {
  return `${String.fromCharCode(65 + (cell % size))}${Math.floor(cell / size) + 1}`;
}

export function renderBoard(columns, label, renderCell, ships, { rows = columns } = {}) {
  const coords = Array.from({ length: columns }, (_, i) => String.fromCharCode(65 + i));
  const divisions = Array.from({ length: Math.max(columns, rows) - 1 }, (_, i) => {
    const line = i + 1;
    return (
      (line < columns ? `M${line} 0V${rows}` : '') + (line < rows ? `M0 ${line}H${columns}` : '')
    );
  }).join('');
  const columnLabels = label
    ? coords
        .map(
          (letter, i) =>
            `<span aria-hidden="true" class="battleship-coordinate" data-board-column="${i}" style="grid-area:1/${i + 2}">${letter}</span>`,
        )
        .join('')
    : '';
  const rowLabels = label
    ? Array.from(
        { length: rows },
        (_, i) =>
          `<span aria-hidden="true" class="battleship-coordinate" data-board-row="${i}" style="grid-area:${i + 2}/1">${i + 1}</span>`,
      ).join('')
    : '';
  const cells = Array.from({ length: columns * rows }, (_, cell) => {
    const row = Math.floor(cell / columns);
    const col = cell % columns;
    return renderCell(cell, boardCoordinate(columns, cell), `grid-area:${row + 2}/${col + 2}`);
  }).join('');
  const accessibility = label ? `role="group" aria-label="${label}"` : 'aria-hidden="true"';
  const dimensions = `--board-size:${columns}${rows !== columns ? `;--board-rows:${rows}` : ''}`;
  return `<div class="battleship-board" ${accessibility} style="${dimensions}">
    ${columnLabels}${rowLabels}${cells}
    <svg class="battleship-grid" aria-hidden="true" viewBox="0 0 ${columns} ${rows}" preserveAspectRatio="none">
      <path d="M0 0H${columns}V${rows}H0Z${divisions}"/>
    </svg>
    ${ships}
  </div>`;
}

export function aimGuideCells(columns, target) {
  const row = Math.floor(target / columns);
  const column = target % columns;
  const guides = [];
  for (let cell = row * columns; cell < target; cell++) guides.push(cell);
  for (let cell = column; cell < target; cell += columns) guides.push(cell);
  return guides;
}
