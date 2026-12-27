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

// These luminance limits leave at least 3:1 contrast against the base colors of every paper.
const lightInkLimit = 0.23;
const darkInkLimit = 0.21;

function luminance(channels) {
  const [red, green, blue] = channels.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastingInk(color, channels, onDarkPaper) {
  const enoughContrast = (value) => (onDarkPaper ? value >= darkInkLimit : value <= lightInkLimit);
  if (enoughContrast(luminance(channels))) return color;

  // Shift all channels together to retain their differences until a channel reaches its limit.
  const shift = (offset) =>
    channels.map((channel) =>
      onDarkPaper ? Math.min(255, channel + offset) : Math.max(0, channel - offset),
    );
  let low = 0;
  let high = 255;
  while (high - low > 1) {
    const offset = Math.floor((low + high) / 2);
    if (enoughContrast(luminance(shift(offset)))) high = offset;
    else low = offset;
  }
  return `rgb(${shift(high).join(' ')})`;
}

function inkStyle(color, index) {
  const hex = color.slice(1);
  const pairs = hex.length === 3 ? [...hex].map((digit) => digit.repeat(2)) : hex.match(/../g);
  const channels = pairs.map((channel) => parseInt(channel, 16));
  const light = contrastingInk(color, channels, false);
  const dark = contrastingInk(color, channels, true);
  return `--four-light-ink-${index}:${light};--four-dark-ink-${index}:${dark}`;
}

const circle =
  '<path d="M-1-16C7-17 14-12 16-4C18 3 14 12 7 15C0 18-7 15-12 11C-17 7-18-2-14-9C-11-14-6-17-1-16Z"/>';
const hatch =
  '<path class="four-hatch" d="M-10-3q2-3 5-5t3-3M-11 5q4-5 9-9t7-7M-7 9q4-5 9-9t8-8M0 11q3-4 6-6t5-5"/>';

function markShape(player) {
  return player === 0 ? circle + hatch : circle;
}

function markAt(player, x, y, pending = false) {
  return `<g class="four-mark four-ink-${player}" transform="translate(${x} ${y})"${pending ? ' data-four-pending visibility="hidden"' : ''}>${markShape(player)}</g>`;
}

function targetAt(player, attributes) {
  return `<g class="four-target four-ink-${player}" ${attributes}>${circle}</g>`;
}

function lineFor(line, player, pending = false) {
  if (!line) return '';
  const first = line[0];
  const last = line.at(-1);
  return `<path class="four-winning-line four-ink-${player}" d="M${columnX(first % columns)} ${landingY(Math.floor(first / columns))}L${columnX(last % columns)} ${landingY(Math.floor(last / columns))}"${pending ? ' data-four-pending visibility="hidden"' : ''}/>`;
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

function renderBoard(game, replayDrop) {
  const interactive = !game.done && !game.replaying;
  const pendingCell = replayDrop ? replayDrop.row * columns + replayDrop.column : -1;
  const board = game.board
    .map((player, index) =>
      player === null
        ? ''
        : markAt(
            player,
            columnX(index % columns),
            landingY(Math.floor(index / columns)),
            index === pendingCell,
          ),
    )
    .join('');
  const arrows = interactive
    ? Array.from({ length: columns }, (_, column) => {
        const x = columnX(column);
        const full = landingRow(game, column) < 0 ? ' four-arrow-full' : '';
        return `<path class="four-arrow${full}" d="M${x} 37v8m-4-4 4 4 4-4"/>`;
      }).join('')
    : '';
  const target = interactive ? targetAt(game.turn, 'data-four-target visibility="hidden"') : '';
  const player = pendingCell < 0 ? game.turn : game.board[pendingCell];
  const falling =
    interactive || replayDrop
      ? `<g data-four-release visibility="hidden"><g class="four-mark four-ink-${player}" data-four-falling-mark>${markShape(player)}</g></g>`
      : '';
  const buttons = Array.from({ length: columns }, (_, column) => renderColumn(game, column)).join(
    '',
  );
  return `<div class="four-board" role="group" aria-label="${t(game.done ? 'game.finalBoard' : 'four.board')}">
    <svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${grid}${outline}${arrows}${board}${lineFor(game.winningLine, game.winner, Boolean(replayDrop))}${target}${falling}</svg>
    <div class="four-columns">${buttons}</div>
  </div>`;
}

function panel(game, session, resultControl, changedTurn, openColorSelectors) {
  const index =
    game.replaying && game.moves.length > 0 && !game.done
      ? 1 - game.turn
      : (game.winner ?? game.turn);
  const player = game.players[index];
  const wins = session?.wins?.[session.playerIds.indexOf(player.id)] ?? 0;
  const status = game.replaying
    ? 'replay.reviewing'
    : game.done
      ? game.winner === null
        ? 'game.result.draw'
        : 'game.result.win'
      : 'game.yourTurn';
  const result = resultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${t(status)}</small>`;
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'toggle-four-in-a-row-color',
    colorDataAttribute: 'data-four-game-color',
    selectorId: 'four-color-selector',
    statusHtml: result,
    nameExtraHtml: `<svg class="four-panel-mark four-mark four-ink-${index}" viewBox="-20 -20 40 40" aria-hidden="true">${markShape(index)}</svg>`,
    trailingHtml: `<span class="four-score" aria-label="${plural('players.wins', wins)}"><strong>${formatNumber(wins)}</strong><small>${t('ticTacToe.winsLabel')}</small></span>`,
    className: `four-player four-ink-${index}${changedTurn ? ' four-turn-change' : ''}`,
    activeStyle: activeBorderStyle(player.color),
  });
}

export function renderFourInARow(
  game,
  session,
  settings,
  { gameOver = false, replay, replayDrop, changedTurn, openColorSelectors = new Set() } = {},
) {
  const result = gameOver
    ? renderResultDialog(
        [
          {
            index: game.winner ?? game.turn,
            title:
              game.winner === null
                ? t('game.result.draw')
                : t('game.result.playerWins', {
                    player: displayPlayerName(game.players[game.winner]),
                  }),
          },
        ],
        {
          canReplay: game.moves.length > 0,
          rematchAction: 'four-in-a-row-rematch',
          menuAction: 'four-in-a-row-menu',
        },
      )
    : '';
  const tools = replay
    ? renderReplayControls({ ...replay, viewerSide: 0 }, { placement: 'center' })
    : game.done
      ? ''
      : renderGameOptionsControl(settings, { gameId: gameIds.fourInARow });
  const playerPanel = panel(game, session, gameOver, changedTurn, openColorSelectors);
  const inks = game.players.map((player, index) => inkStyle(player.color, index)).join(';');
  const reviewClass = replay ? ' four-review four-replay' : gameOver ? ' four-review' : '';
  return `<div class="game four-game${reviewClass}" style="${inks}"><div class="boardwrap four-boardwrap">${renderBoard(game, replayDrop)}</div>${replay ? tools + playerPanel : playerPanel + tools}${result}</div>`;
}

export function positionDropPreview(board, column, row) {
  const mark = board.querySelector('[data-four-release]');
  const target = board.querySelector('[data-four-target]');
  if (!mark) return;
  const visible = row >= 0;
  mark.setAttribute('visibility', visible ? 'visible' : 'hidden');
  target?.setAttribute('visibility', visible ? 'visible' : 'hidden');
  if (!visible) return;
  const x = columnX(column);
  mark.setAttribute('transform', `translate(${x} ${launchY})`);
  target?.setAttribute('transform', `translate(${x} ${landingY(row)})`);
}

function winningExamples() {
  const examples = [
    ['....', '....', '....', '0000'],
    ['.0..', '.0..', '.0..', '.0..'],
    ['...0', '..01', '.011', '0111'],
  ];
  return examples
    .map((example, index) => {
      const y = index === 0 ? 100 : 0;
      const marks = example
        .flatMap((row, rowIndex) =>
          [...row].map((cell, column) =>
            cell === '.' ? '' : markAt(Number(cell), columnX(column), (rowIndex + 0.5) * cellSize),
          ),
        )
        .join('');
      const lines = ['M25 175H175', 'M75 25V175', 'M25 175 175 25'];
      return `<g transform="translate(${8 + index * 115} 7) scale(.52)"><path class="four-outline" d="M2 ${y}V199Q101 197 198 199V${y}"/><path class="four-grid" d="M50 ${y}V199M100 ${y}V199M150 ${y}V199M2 150H198${index ? 'M2 50H198M2 100H198' : ''}"/>${marks}<path class="four-winning-line four-ink-0" d="${lines[index]}"/></g>`;
    })
    .join('');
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
    turn: `${bottom}${markAt(1, 75, launchY)}<path class="four-arrow" d="M98 20h77m-12-9 12 9-12 9"/>`,
    drop: `${bottom}<path class="four-arrow" d="M175 29v214m-10-12 10 12 10-12"/>${disc(1, 3, 4)}`,
    win: winningExamples(),
    draw,
    tip: `${bottom}${disc(1, 3, 4)}<path class="four-arrow" d="M175 34v150m-12-12 12 12 12-12"/>${targetAt(0, `transform="translate(175 ${landingY(3)})"`)}`,
  };
  return renderIllustratedRules({
    objective: t('four.rules.objective'),
    menuAction: 'four-in-a-row-menu',
    steps: Object.entries(diagrams).map(([key, diagram]) => ({
      title: t(`four.rules.${key}.title`),
      body: t(`four.rules.${key}.body`),
      illustration: `<svg class="four-rule-diagram" viewBox="${key === 'win' ? '0 0 350 118' : `0 0 ${width} ${height}`}" aria-hidden="true">${key === 'win' ? '' : grid + outline}${diagram}</svg>`,
    })),
  });
}
