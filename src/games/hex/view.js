import { palette } from '../../constants.js';
import { renderGameOptionsControl } from '../../game/view.js';
import {
  renderPlayerPanel,
  renderReplayControls,
  renderResultDialog,
  turnCueAttributes,
} from '../../game/shared-view.js';
import { displayPlayerName, formatNumber, getLocale, t } from '../../i18n.js';
import { renderMatchHistory, renderRankedPlayers } from '../../screens/players.js';
import { renderGameMenu } from '../../screens/menu.js';
import { renderIllustratedRules } from '../../screens/rules.js';
import { gameIds } from '../registry.js';
import { hexPlayerStats, rankedHexPlayers } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';

function renderPanel(game, index, openColorSelectors, showResultControl = false) {
  const active = !game.done && !game.replaying && game.turn === index;
  const status = showResultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${t(game.replaying ? 'replay.reviewing' : game.done ? 'game.finalBoard' : active ? 'game.yourTurn' : 'game.waiting')}</small>`;
  const side = t(`hex.side.${game.sides[index]}`);
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'toggle-hex-color',
    colorDataAttribute: 'data-hex-game-color',
    selectorId: `hex-color-selector-${index}`,
    turnFrame: true,
    statusHtml: status,
    trailingHtml: `<span class="sr-only">${t('hex.connectSides', { sides: side })}</span>`,
    className: 'hex-player',
  });
}

function hexPoints(cx, cy, radius) {
  return [-90, -30, 30, 90, 150, 210].map((angle) => {
    const radians = (Math.PI / 180) * angle;
    return [cx + Math.cos(radians) * radius, cy + Math.sin(radians) * radius];
  });
}

function point([x, y]) {
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

function path(points) {
  return points.map(point).join(' ');
}

export function renderHexBoard(game) {
  const radius = 26;
  const hexWidth = Math.sqrt(3) * radius;
  const rowOffset = hexWidth / 2;
  const rowStep = radius * 1.5;
  const margin = 18;
  const centers = Array.from({ length: game.size }, (_, row) =>
    Array.from({ length: game.size }, (_, column) => ({
      cx: margin + hexWidth / 2 + column * hexWidth + row * rowOffset,
      cy: margin + radius + row * rowStep,
    })),
  );
  const vertices = centers.map((row) => row.map(({ cx, cy }) => hexPoints(cx, cy, radius)));
  const width = margin * 2 + game.size * hexWidth + (game.size - 1) * rowOffset;
  const height = margin * 2 + radius * 2 + (game.size - 1) * rowStep;
  const horizontalPlayer = game.sides.indexOf('horizontal');
  const verticalPlayer = game.sides.indexOf('vertical');
  const horizontalColor = game.players[horizontalPlayer].color;
  const verticalColor = game.players[verticalPlayer].color;
  const top = [vertices[0][0][5]];
  const bottom = [vertices.at(-1)[0][4]];
  const left = [vertices[0][0][5]];
  const right = [vertices[0].at(-1)[1]];
  for (let column = 0; column < game.size; column += 1) {
    top.push(vertices[0][column][0], vertices[0][column][1]);
    bottom.push(vertices.at(-1)[column][3], vertices.at(-1)[column][2]);
  }
  for (let row = 0; row < game.size; row += 1) {
    left.push(vertices[row][0][4]);
    if (row < game.size - 1) left.push(vertices[row][0][3]);
    right.push(vertices[row].at(-1)[2]);
    if (row < game.size - 1) right.push(vertices[row + 1].at(-1)[1]);
  }
  const borders = `<polyline class="hex-border" points="${path(left)}" stroke="${horizontalColor}"/><polyline class="hex-border" points="${path(right)}" stroke="${horizontalColor}"/><polyline class="hex-border" points="${path(top)}" stroke="${verticalColor}"/><polyline class="hex-border" points="${path(bottom)}" stroke="${verticalColor}"/>`;
  const winning = new Map(game.winningPath.map((cell, index) => [cell, index]));
  const winningOrigin = winning.get(game.lastMove) ?? 0;
  const cells = game.board
    .map((owner, cell) => {
      const row = Math.floor(cell / game.size);
      const column = cell % game.size;
      const { cx, cy } = centers[row][column];
      const swappable = game.swap.available && cell === game.firstMove;
      const available = owner === null && !game.done && !game.replaying;
      const interactive = available || (swappable && !game.replaying);
      const player = owner === null ? null : game.players[owner];
      const label = swappable
        ? t('hex.swap.firstStone', { player: displayPlayerName(player) })
        : owner === null
          ? t('game.emptyCell', { row: formatNumber(row + 1), column: formatNumber(column + 1) })
          : t('hex.occupiedCell', {
              player: displayPlayerName(player),
              row: formatNumber(row + 1),
              column: formatNumber(column + 1),
            });
      const classes = [
        'hex-cell',
        owner !== null ? 'occupied' : '',
        game.lastMove === cell ? 'last' : '',
        winning.has(cell) ? 'winning' : '',
        swappable ? 'swappable' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const stone = player
        ? `<circle class="hex-stone" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(radius * 0.61).toFixed(1)}" fill="${player.color}"/>`
        : '';
      const swapIndicator = swappable
        ? `<g class="hex-swap-indicator" aria-hidden="true" transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><circle r="10"/><path d="M-6-3H5M2-6L5-3 2 0M6 3H-5M-2 0L-5 3-2 6"/></g>`
        : '';
      const polygon = `<polygon class="${classes}" points="${path(vertices[row][column])}" aria-label="${escapeHtml(label)}" ${interactive ? `tabindex="0" role="button" data-hex-cell="${cell}"` : ''}/>`;
      const winningStyle = winning.has(cell)
        ? ` style="--hex-winning-color:${player.color};--hex-winning-delay:${Math.abs(winning.get(cell) - winningOrigin) * 160}ms"`
        : '';
      return `<g class="hex-space${winning.has(cell) ? ' winning-space' : ''}"${winningStyle}>${polygon}${stone}${swapIndicator}</g>`;
    })
    .join('');
  return `<svg class="hex-board${winning.size ? ' has-winning-path' : ''}" style="--hex-turn-color:${game.players[game.turn].color}" viewBox="0 0 ${width.toFixed(1)} ${height.toFixed(1)}" role="group" aria-label="${t(game.done ? 'game.finalBoard' : 'hex.board')}">${cells}${borders}</svg>`;
}

function renderResult(game) {
  const faces = [1, 0].map((index) => ({
    index,
    resultKey: game.winner === index ? 'win' : 'loss',
  }));
  return renderResultDialog(faces, {
    canReplay: Array.isArray(game.moves) && game.moves.length > 0,
    rematchAction: 'hex-rematch',
    menuAction: 'hex-menu',
  });
}

export function renderHexGame(
  game,
  settings,
  gameOver = false,
  openColorSelectors = new Set(),
  replayState = null,
) {
  const announcement = game.done
    ? t('hex.winAnnouncement', { player: displayPlayerName(game.players[game.winner]) })
    : game.swap.available
      ? t('hex.swap.announcement', { player: displayPlayerName(game.players[game.turn]) })
      : t('game.yourTurn');
  const options =
    game.done || game.replaying ? '' : renderGameOptionsControl(settings, { gameId: gameIds.hex });
  const replayControls = replayState ? renderReplayControls(replayState) : '';
  const liveAnnouncement = replayState
    ? ''
    : `<p class="sr-only" role="status" aria-live="polite">${announcement}</p>`;
  return `<div class="game hex-game${replayState ? ' replay-mode' : ''}">${renderPanel(game, 1, openColorSelectors, gameOver)}<div class="boardwrap hex-boardwrap"${turnCueAttributes(game, gameIds.hex)}>${renderHexBoard(game)}${liveAnnouncement}${replayControls}</div>${renderPanel(game, 0, openColorSelectors, gameOver)}${options}${gameOver ? renderResult(game) : ''}</div>`;
}

export function renderHexMenu(hasActiveGame, random, settings) {
  return renderGameMenu(gameIds.hex, hasActiveGame, settings, random);
}

export function renderHexPlayers(store) {
  return renderRankedPlayers('hex', rankedHexPlayers(store, getLocale()));
}

export function renderHexPlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  return player ? renderMatchHistory('hex', player, hexPlayerStats(store, id)) : null;
}

function ruleDiagrams() {
  const edges = (vertices) => vertices.slice(1).map((vertex, index) => [vertices[index], vertex]);
  const edgeKey = (edge) => edge.map(point).sort().join(' ');
  const drawEdges = (segments, className) => {
    const drawing = segments
      .map(([from, to], index) => {
        const [x, y] = from;
        const [endX, endY] = to;
        const dx = endX - x;
        const dy = endY - y;
        const length = Math.hypot(dx, dy);
        const bend = Math.abs(dx) < 0.01 ? 0 : [0.55, -0.45, 0.35][index % 3];
        const control = [
          (x + endX) / 2 - (dy / length) * bend,
          (y + endY) / 2 + (dx / length) * bend,
        ];
        return `M${point(from)}Q${point(control)} ${point(to)}`;
      })
      .join('');
    return `<path class="${className}" d="${drawing}"/>`;
  };
  const grid = (cells, borders = []) => {
    const visible = new Map();
    for (const vertices of cells) {
      for (const edge of edges([...vertices, vertices[0]])) visible.set(edgeKey(edge), edge);
    }
    for (const edge of borders) visible.delete(edgeKey(edge));
    return drawEdges([...visible.values()], 'rabbit-grid hex-rule-cells');
  };
  const hatchLines = [
    'M-.71-.17Q-.45-.48-.16-.71M-.71 .14Q-.37-.25 .16-.72M-.54 .41Q-.1-.07 .44-.58M-.3 .64Q.17 .14 .64-.35M.04 .71Q.41 .34 .71-.01',
    'M-.68-.21Q-.46-.46-.18-.7M-.73 .1Q-.25-.38 .12-.72M-.57 .36Q-.11-.08 .42-.6M-.35 .61Q.08 .19 .62-.35M.02 .71Q.37 .3 .71-.02',
  ];
  const stone = (cx, cy, player, radius, index = 0) => {
    const color = player === 1 ? 'red' : 'blue';
    const size = radius * 0.61;
    const mirror = player === 1 ? size : -size;
    return `<circle class="hex-rule-stone ${color}" cx="${cx}" cy="${cy}" r="${size}"/><path class="hex-rule-hatch ${color}" d="${hatchLines[index % hatchLines.length]}" transform="translate(${cx} ${cy}) scale(${mirror} ${size})"/>`;
  };
  const occupied = (cx, cy, player) =>
    `${grid([hexPoints(cx, cy, 20)])}${stone(cx, cy, player, 20)}`;
  const width = 24;
  const radius = width / Math.sqrt(3);
  const centers = Array.from({ length: 3 }, (_, row) =>
    Array.from({ length: 3 }, (_, column) => [
      56 + (column + row / 2 - 1.5) * width,
      46 + (row - 1) * radius * 1.5,
    ]),
  );
  const board = centers.map((row) => row.map(([x, y]) => hexPoints(x, y, radius)));
  const [leftTop, leftMiddle, leftBottom] = board.map((row) => row[0]);
  const [rightTop, rightMiddle, rightBottom] = board.map((row) => row[2]);
  const left = [leftTop[5], leftTop[4], leftTop[3], leftMiddle[4], leftMiddle[3], leftBottom[4]];
  const right = [
    rightTop[1],
    rightTop[2],
    rightMiddle[1],
    rightMiddle[2],
    rightBottom[1],
    rightBottom[2],
  ];
  const top = [leftTop[5], ...board[0].flatMap((vertices) => [vertices[0], vertices[1]])];
  const bottom = [leftBottom[4], ...board[2].flatMap((vertices) => [vertices[3], vertices[2]])];
  const borders = [
    ['blue', top],
    ['blue', bottom],
    ['red', left],
    ['red', right],
  ];
  const boundary = borders.map(([color, vertices]) => [color, edges(vertices)]);
  const winningCells = [centers[2][0], centers[1][1], centers[1][2]];
  const [start, , end] = winningCells;
  const tracePoints = [
    [start[0] - width / 2, start[1]],
    ...winningCells,
    [end[0] + width / 2, end[1]],
  ];
  const trace = `M${tracePoints.map(point).join('L')}`;
  const traceMask = `<mask id="hex-rules-trace-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><rect width="100%" height="100%" fill="white"/><g fill="black">${winningCells.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${radius * 0.61}"/>`).join('')}</g></mask>`;
  const winningStones = winningCells.map(([x, y], index) => stone(x, y, 1, radius, index)).join('');
  const connectRadius = 17;
  const connectWidth = Math.sqrt(3) * connectRadius;
  const connectCells = [
    [43, 40],
    [43 + connectWidth / 2, 65.5],
    [43 + connectWidth * 1.5, 65.5],
  ];

  return {
    place: occupied(65, 55, 1),
    connect: `${grid(connectCells.map(([x, y]) => hexPoints(x, y, connectRadius)))}${stone(43, 40, 2, connectRadius)}${stone(57.7, 65.5, 2, connectRadius, 1)}${stone(87.2, 65.5, 2, connectRadius)}`,
    path: `${grid(
      board.flat(),
      boundary.flatMap(([, segments]) => segments),
    )}${traceMask}<path class="hex-rule-trace" d="${trace}" mask="url(#hex-rules-trace-mask)"/>${winningStones}${boundary.map(([color, segments]) => drawEdges(segments, `hex-rule-board-border ${color}`)).join('')}`,
    swap: `${occupied(32, 55, 1)}<path class="rabbit-grid hex-rule-swap-arrow" d="M58 50h14m-4-3 4 3-4 3M72 60H58m4-3-4 3 4 3"/>${occupied(98, 55, 2)}`,
  };
}

export function renderHexRules() {
  return renderIllustratedRules({
    className: 'hex-rules',
    objective: t('hex.rules.tagline'),
    menuAction: 'hex-menu',
    steps: Object.entries(ruleDiagrams()).map(([key, diagram], index) => ({
      title: `${formatNumber(index + 1)}. ${t(`hex.rules.${key}.title`)}`,
      body: t(`hex.rules.${key}.body`),
      illustration: `<svg class="hex-rule-diagram ${key}" style="--hex-rule-red:${palette[7]};--hex-rule-blue:${palette[11]}" viewBox="${key === 'path' ? '0 0 112 92' : '0 0 130 110'}" aria-hidden="true" focusable="false">${diagram}</svg>`,
    })),
  });
}
