import { renderGameOptions } from '../../game/view.js';
import {
  renderPlayerPanel,
  renderReplayControls,
  renderResultDialog,
} from '../../game/shared-view.js';
import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { renderPaperDetails } from '../../screens/menu.js';
import { hexPlayerStats, rankedHexPlayers } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';

function renderPanel(game, index, openColorSelectors, showResultControl = false) {
  const player = game.players[index];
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
    statusHtml: status,
    trailingHtml: `<span class="hex-side-label">${t('hex.connectSides', { sides: side })}</span>`,
    className: 'hex-player',
    activeStyle: active ? `--hex-player-color:${player.color}` : '',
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
          ? t('hex.emptyCell', { row: formatNumber(row + 1), column: formatNumber(column + 1) })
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
  return renderResultDialog(
    [1, 0].map((index) => ({
      index,
      resultKey: game.winner === index ? 'win' : 'loss',
      scores: [],
      actions: [
        { action: 'view-final-board', label: t('game.viewFinalBoard') },
        ...(Array.isArray(game.moves) && game.moves.length
          ? [{ action: 'replay-open', label: t('replay.action') }]
          : []),
        { action: 'hex-rematch', label: t('game.rematch') },
        { action: 'hex-menu', label: t('common.menu') },
      ],
    })),
  );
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
    game.done || game.replaying
      ? ''
      : `<div class="tools"><button class="game-options-trigger" data-action="open-hex-options" aria-haspopup="dialog" aria-controls="game-options">${t('game.options')}</button></div><dialog id="game-options" class="game-options" aria-labelledby="game-options-title">${renderGameOptions(settings, game.firstMove !== null, 'hex.menu')}</dialog>`;
  const replayControls = replayState ? renderReplayControls(replayState) : '';
  const liveAnnouncement = replayState
    ? ''
    : `<p class="sr-only" role="status" aria-live="polite">${announcement}</p>`;
  return `<div class="game hex-game${replayState ? ' replay-mode' : ''}">${renderPanel(game, 1, openColorSelectors, gameOver)}<div class="boardwrap hex-boardwrap">${renderHexBoard(game)}${liveAnnouncement}${replayControls}</div>${renderPanel(game, 0, openColorSelectors, gameOver)}${options}${gameOver ? renderResult(game) : ''}</div>`;
}

export function renderHexMenu(hasActiveGame, random = Math.random) {
  return `<div class="center menu-page">${renderPaperDetails(random)}<h1>Hex</h1><p class="game-alias">${t('catalog.hex.subtitle')}</p><p class="note">${t('hex.tagline')}</p><div class="menu">${hasActiveGame ? `<button data-action="hex-resume">${t('menu.resume')}</button>` : ''}<button data-action="hex-new">${t('menu.new')}</button><button data-action="hex-players">${t('menu.players')}</button><button data-action="hex-rules">${t('menu.rules')}</button><button data-action="catalog">${t('menu.catalog')}</button></div></div>`;
}

export function renderHexPlayers(store) {
  const ranked = rankedHexPlayers(store, getLocale());
  const content = ranked.length
    ? ranked
        .map(({ player, stats }) => {
          const rate = Math.round((stats.wins / stats.rows.length) * 100);
          return `<button data-hex-player="${escapeHtml(player.id)}">${escapeHtml(displayPlayerName(player))}<br><small>${plural('players.wins', stats.wins)} · ${plural('players.games', stats.rows.length)} · ${t('players.winRate', { value: formatNumber(rate) })}</small></button>`;
        })
        .join('')
    : `<p>${t('players.empty')}</p>`;
  return `<h2>${t('players.title')}</h2><div class="history">${content}</div><button data-action="hex-menu">${t('common.back')}</button>`;
}

export function renderHexPlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  if (!player) return null;
  const stats = hexPlayerStats(store, id);
  const rows = stats.rows
    .slice()
    .reverse()
    .map((entry) => {
      const opponent = entry.players.find((candidate) => candidate.id !== id);
      const result = entry.winnerId === id ? 'win' : 'loss';
      return `<article>${escapeHtml(displayPlayerName(opponent))} · ${t(`players.result.${result}`)}<br><small>${formatDate(entry.date)} · ${formatNumber(entry.size)} × ${formatNumber(entry.size)}</small></article>`;
    })
    .join('');
  const rate = stats.rows.length ? Math.round((stats.wins / stats.rows.length) * 100) : 0;
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', stats.wins)} · ${plural('players.losses', stats.losses)}<br>${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${rows}</div><button data-action="hex-players">${t('common.back')}</button>`;
}

function ruleDiagram(kind) {
  const stone = (cx, cy, color) =>
    `<polygon class="hex-rule-stone ${color}" points="${path(hexPoints(cx, cy, 20))}"/>`;
  const diagrams = {
    place: stone(65, 55, 'red'),
    connect: [stone(30, 28, 'blue'), stone(47.3, 58, 'blue'), stone(81.9, 58, 'blue')].join(''),
    path: [
      stone(22, 20, 'red'),
      stone(39.3, 50, 'red'),
      stone(73.9, 50, 'red'),
      stone(91.2, 80, 'red'),
    ].join(''),
    swap: `${stone(32, 55, 'red')}<path class="hex-rule-swap-arrow" d="M55 48H77M70 41l7 7-7 7M75 62H53M60 55l-7 7 7 7"/>${stone(98, 55, 'blue')}`,
  };
  return `<svg class="hex-rule-diagram ${kind}" viewBox="0 0 130 110" aria-hidden="true" focusable="false">${diagrams[kind]}</svg>`;
}

export function renderHexRules() {
  const keys = ['place', 'connect', 'path', 'swap'];
  const steps = keys
    .map(
      (key, index) =>
        `<article class="rules-step"><div class="rules-illustration">${ruleDiagram(key)}</div><div class="rules-copy"><h3><span>${index + 1}.</span> ${t(`hex.rules.${key}.title`)}</h3><p>${t(`hex.rules.${key}.body`)}</p></div></article>`,
    )
    .join('');
  return `<section class="static-page rules-page"><header><h2>${t('hex.rules.title')}</h2><p class="rules-tagline">${t('hex.rules.tagline')}</p></header><div class="rules-steps">${steps}</div><button data-action="hex-menu">${t('common.back')}</button></section>`;
}
