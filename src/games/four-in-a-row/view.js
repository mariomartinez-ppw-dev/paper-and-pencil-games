import { activeBorderStyle, renderGameOptionsControl } from '../../game/view.js';
import {
  renderPlayerPanel,
  renderReplayControls,
  renderResultDialog,
} from '../../game/shared-view.js';
import { displayPlayerName, formatNumber, plural, t } from '../../i18n.js';
import { escapeHtml } from '../../utils.js';
import { gameIds } from '../registry.js';
import { renderIllustratedRules } from '../../screens/rules.js';
import { columns, landingRow, rows } from './Game.js';

const cellSize = 50;
export const launchY = 18;
const boardTop = 48;
const width = columns * cellSize;
const height = boardTop + rows * cellSize + 3;
const columnX = (column) => (column + 0.5) * cellSize;

export const landingY = (row) => boardTop + (row + 0.5) * cellSize;

const outline =
  '<path class="four-outline" d="M2 49Q4 142 2 229T3 346Q132 345 253 346T348 345Q347 241 348 164T348 49"/>';
const grid = `<path class="four-grid" d="${Array.from({ length: columns - 1 }, (_, index) => {
  const x = (index + 1) * cellSize;
  return `M${x} ${boardTop}q2 96 0 198t0 100`;
}).join('')}${Array.from({ length: rows - 1 }, (_, index) => {
  const y = boardTop + (index + 1) * cellSize;
  return `M3 ${y}q114 -2 230 0t114 0`;
}).join('')}"/>`;

function relativeLuminance(channels) {
  const [red, green, blue] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function adjustedInk(channels, target, end) {
  // These bounds keep strokes legible against the darkest light paper and lightest dark paper.
  const usable = (values) =>
    end ? relativeLuminance(values) >= target : relativeLuminance(values) <= target;
  if (usable(channels)) return `rgb(${channels.join(' ')})`;
  // Shift channels together to preserve the hue and channel differences before blending.
  const offset = end ? 255 - Math.max(...channels) : -Math.min(...channels);
  const shifted = channels.map((channel) => channel + offset);
  const shiftIsEnough = usable(shifted);
  const from = shiftIsEnough ? channels : shifted;
  const to = shiftIsEnough ? shifted : [end, end, end];
  let mixed = from;
  for (let percent = 1; percent <= 100; percent++) {
    mixed = from.map((channel, index) =>
      Math.round(channel + ((to[index] - channel) * percent) / 100),
    );
    if (usable(mixed)) break;
  }
  return `rgb(${mixed.join(' ')})`;
}

function inkStyle(color, index) {
  const hex = color.slice(1);
  const pairs = hex.length === 3 ? [...hex].map((digit) => digit.repeat(2)) : hex.match(/../g);
  const channels = pairs.map((pair) => Number.parseInt(pair, 16));
  return `--four-light-ink-${index}:${adjustedInk(channels, 0.22, 0)};--four-dark-ink-${index}:${adjustedInk(channels, 0.26, 255)}`;
}

function markShape(player) {
  const circle = '<path d="M0-16C8-17 16-10 16 0S9 16 0 16-16 10-16 0-9-16 0-16Z"/>';
  return player === 0
    ? `${circle}<path class="four-hatch" d="m-10-3 8-8m-9 16L5-11M-7 9 10-8M0 11 11 0"/>`
    : circle;
}

function markAt(player, x, y) {
  return `<g class="four-mark four-ink-${player}" transform="translate(${x} ${y})">${markShape(player)}</g>`;
}

function lineFor(line, player) {
  if (!line) return '';
  const first = line[0];
  const last = line.at(-1);
  return `<path class="four-winning-line four-ink-${player}" d="M${columnX(first % columns)} ${landingY(Math.floor(first / columns))}L${columnX(last % columns)} ${landingY(Math.floor(last / columns))}"/>`;
}

function renderColumn(game, column) {
  const row = landingRow(game, column);
  const cells = Array.from({ length: rows }, (_, index) => {
    const player = game.board[index * columns + column];
    return t(player === null ? 'four.empty' : player === 0 ? 'four.hatched' : 'four.ring');
  }).join(', ');
  const number = formatNumber(column + 1);
  const reviewing = game.done || game.replaying;
  const columnLabel = reviewing ? 'four.column' : row < 0 ? 'four.fullColumn' : 'four.dropColumn';
  const action = t(columnLabel, { column: number });
  const label = `${action}. ${cells}`;
  return `<button type="button" class="four-column" data-four-column="${column}" data-row="${row}" aria-label="${escapeHtml(label)}" aria-disabled="${reviewing || row < 0}"${reviewing ? ' tabindex="-1"' : ''}></button>`;
}

function renderBoard(game) {
  const interactive = !game.done && !game.replaying;
  const board = game.board
    .map((player, index) =>
      player === null
        ? ''
        : markAt(player, columnX(index % columns), landingY(Math.floor(index / columns))),
    )
    .join('');
  const arrows = interactive
    ? Array.from({ length: columns }, (_, column) => {
        const x = columnX(column);
        const full = landingRow(game, column) < 0 ? ' four-arrow-full' : '';
        return `<path class="four-arrow${full}" d="M${x} 37v8m-4-4 4 4 4-4"/>`;
      }).join('')
    : '';
  const preview = interactive
    ? `<circle class="four-target four-ink-${game.turn}" data-four-target r="17" visibility="hidden"/><g data-four-release visibility="hidden"><g class="four-mark four-ink-${game.turn}" data-four-falling-mark>${markShape(game.turn)}</g></g>`
    : '';
  const buttons = Array.from({ length: columns }, (_, column) => renderColumn(game, column)).join(
    '',
  );
  return `<div class="four-board" role="group" aria-label="${t(game.done ? 'game.finalBoard' : 'four.board')}">
    <svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${grid}${outline}${arrows}${board}${lineFor(game.winningLine, game.winner)}${preview}</svg>
    <div class="four-columns">${buttons}</div>
  </div>`;
}

function panel(game, session, resultControl, changedTurn, openColorSelectors) {
  const index = game.winner ?? game.turn;
  const player = game.players[index];
  const wins = session?.wins?.[session.playerIds.indexOf(player.id)] ?? 0;
  const status = game.done
    ? game.winner === null
      ? 'game.result.draw'
      : 'game.result.win'
    : 'game.yourTurn';
  const result = resultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : '';
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'toggle-four-in-a-row-color',
    colorDataAttribute: 'data-four-game-color',
    selectorId: 'four-color-selector',
    statusHtml: `<small>${t(status)}</small>`,
    nameExtraHtml: `<svg class="four-panel-mark four-mark four-ink-${index}" viewBox="-20 -20 40 40" aria-hidden="true">${markShape(index)}</svg>`,
    trailingHtml: `${result}<span class="four-score" aria-label="${plural('players.wins', wins)}"><strong>${formatNumber(wins)}</strong><small>${t('ticTacToe.winsLabel')}</small></span>`,
    className: `four-player${changedTurn ? ' four-turn-change' : ''}`,
    activeStyle: activeBorderStyle(player.color),
  });
}

export function renderFourInARow(
  game,
  session,
  settings,
  { gameOver = false, replay, changedTurn, openColorSelectors = new Set() } = {},
) {
  const result = gameOver
    ? renderResultDialog(
        [
          {
            index: game.winner ?? game.turn,
            resultKey: game.winner === null ? 'draw' : 'win',
            message: game.winner === null ? '' : displayPlayerName(game.players[game.winner]),
          },
        ],
        {
          canReplay: true,
          rematchAction: 'four-in-a-row-rematch',
          menuAction: 'four-in-a-row-menu',
        },
      )
    : '';
  const tools = replay
    ? renderReplayControls(replay, { placement: 'center' })
    : game.done
      ? '<div class="four-tools-space" aria-hidden="true"></div>'
      : renderGameOptionsControl(settings, { gameId: gameIds.fourInARow });
  const playerPanel = replay ? '' : panel(game, session, gameOver, changedTurn, openColorSelectors);
  const inks = game.players.map((player, index) => inkStyle(player.color, index)).join(';');
  return `<div class="game four-game" style="${inks}"><div class="boardwrap four-boardwrap">${renderBoard(game)}</div>${playerPanel}${tools}${result}</div>`;
}

export function positionDropPreview(board, column, row) {
  const mark = board.querySelector('[data-four-release]');
  const target = board.querySelector('[data-four-target]');
  if (!mark || !target) return;
  const visible = row >= 0;
  mark.setAttribute('visibility', visible ? 'visible' : 'hidden');
  target.setAttribute('visibility', visible ? 'visible' : 'hidden');
  if (!visible) return;
  const x = columnX(column);
  mark.setAttribute('transform', `translate(${x} ${launchY})`);
  target.setAttribute('cx', x);
  target.setAttribute('cy', landingY(row));
}

export function renderFourInARowRules() {
  const disc = (player, column, row) => markAt(player, columnX(column), landingY(row));
  const bottom = [disc(0, 1, 5), disc(1, 2, 5), disc(0, 3, 5)].join('');
  const draw = Array.from({ length: rows * columns }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    return disc((row + Math.floor(column / 2)) % 2, column, row);
  }).join('');
  const diagrams = {
    turn: `${bottom}${markAt(1, 125, launchY)}<path class="four-arrow" d="M148 20h91m-12-9 12 9-12 9"/>`,
    drop: `${bottom}<path class="four-arrow" d="M125 29v191m-10-12 10 12 10-12"/>${disc(1, 2, 4)}`,
    win: `${[1, 2, 3, 4].map((column) => disc(0, column, 5)).join('')}${disc(1, 1, 4)}${disc(1, 2, 4)}${disc(1, 1, 3)}${lineFor([36, 37, 38, 39], 0)}`,
    draw,
    tip: `${bottom}${disc(1, 3, 4)}<path class="four-arrow" d="M175 34v150m-12-12 12 12 12-12"/><circle class="four-target four-ink-0" cx="175" cy="${landingY(3)}" r="17"/>`,
  };
  return renderIllustratedRules({
    objective: t('four.rules.objective'),
    menuAction: 'four-in-a-row-menu',
    steps: Object.entries(diagrams).map(([key, diagram]) => ({
      title: t(`four.rules.${key}.title`),
      body: t(`four.rules.${key}.body`),
      illustration: `<svg class="four-rule-diagram" viewBox="0 0 ${width} ${height}" aria-hidden="true">${grid}${outline}${diagram}</svg>`,
    })),
  });
}
