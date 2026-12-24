import {
  renderPlayerPanel,
  renderReplayControls,
  renderResultDialog,
} from '../../game/shared-view.js';
import { activeBorderStyle, renderGameOptionsControl } from '../../game/view.js';
import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { renderGameMenu } from '../../screens/menu.js';
import { renderRankedPlayers } from '../../screens/players.js';
import { matchPlayerStats, rankMatchPlayers } from '../../state/app-store.js';
import { contrast, escapeHtml } from '../../utils.js';
import { gameIds } from '../registry.js';
import { legalMoves, playMove } from './Game.js';
import { bottomGoal, goalLeft, kickoff, outline, pitch, topGoal } from './config.js';

const { width, height, goalWidth, goalDepth } = pitch;
const boardWidth = width + 1;
const boardHeight = bottomGoal - topGoal + 1;
const svgBounds = [-0.5, topGoal - 0.5, boardWidth, boardHeight].join(' ');
const perimeter = outline.map((point) => point.join(',')).join(' ');
const grid = [
  ...Array.from({ length: width - 1 }, (_, index) => `M${index + 1} 0v${height}`),
  ...Array.from({ length: height - 1 }, (_, index) => `M0 ${index + 1}h${width}`),
].join(' ');
const dots = Array.from({ length: height + 1 }, (_, y) =>
  Array.from({ length: width + 1 }, (_, x) => `<circle cx="${x}" cy="${y}" r=".032"/>`).join(''),
).join('');

function circle([x, y], className, radius) {
  return `<circle class="${className}" cx="${x}" cy="${y}" r="${radius}"/>`;
}

function segment([x1, y1], [x2, y2], className, color = '') {
  return `<line class="${className}" pathLength="1" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${color ? ` stroke="${color}"` : ''}/>`;
}

function ballFill(color) {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : '#000';
}

function renderBoard(game, animate) {
  const last = game.moves.at(-1);
  const moves = game.moves
    .map(({ from, to, player }, index) => {
      const current = index === game.moves.length - 1;
      const color = game.players[player].color;
      const hex = color.length === 4 ? color.replace(/[^#]/g, (digit) => digit.repeat(2)) : color;
      const stroke = segment(from, to, 'soccer-move', color);
      const outline = segment(from, to, 'soccer-move-outline', contrast(hex));
      return `<g class="soccer-line${current ? ' soccer-last' : ''}${current && animate ? ' soccer-drawing' : ''}">${outline}${stroke}</g>`;
    })
    .join('');
  const ballColor = game.done || game.replaying ? '#000' : ballFill(game.players[game.turn].color);
  const ballMotion =
    animate && last
      ? `--ball-x:${last.from[0] - last.to[0]}px;--ball-y:${last.from[1] - last.to[1]}px;--ball-from:${game.replaying ? ballColor : ballFill(game.players[last.player].color)}`
      : '';
  const options = game.replaying ? [] : legalMoves(game);
  const targets = options
    .map(([x, y]) => {
      const position = `left:${(100 * x) / boardWidth}%;top:${(100 * (y - topGoal)) / boardHeight}%`;
      const relativeX = game.turn ? width - x : x;
      const relativeY = game.turn ? bottomGoal - y : y - topGoal;
      const label = t('soccer.destination', {
        row: formatNumber(relativeY + 1),
        column: formatNumber(relativeX + 1),
      });
      const outcome = playMove(game, [x, y]);
      const bounce = outcome.bounced && !outcome.done;
      const accessibleLabel = bounce
        ? t('soccer.bounceDestination', { destination: label })
        : label;
      return `<button type="button" class="soccer-target${bounce ? ' soccer-target-bounce' : ''}" style="${position}" data-action="soccer-move" data-point="${x},${y}" aria-label="${accessibleLabel}"></button>`;
    })
    .join('');
  const goalShading = [topGoal, height]
    .map(
      (y) =>
        `<rect class="soccer-goal" x="${goalLeft}" y="${y}" width="${goalWidth}" height="${goalDepth}"/>`,
    )
    .join('');
  return `<div class="soccer-pitch" style="--pitch-width:${boardWidth};--pitch-height:${boardHeight}" role="group" aria-label="${t(game.done ? 'game.finalBoard' : 'soccer.board')}">
    <svg viewBox="${svgBounds}" aria-hidden="true" focusable="false">
      ${goalShading}<path class="soccer-grid" d="${grid}"/><g class="soccer-dots">${dots}</g>
      <polyline class="soccer-wall" points="${perimeter}"/>
      ${circle(kickoff, 'soccer-center', '.22')}${moves}
      <g class="soccer-match-ball${ballMotion ? ' soccer-rolling' : ''}" style="--ball-color:${ballColor};${ballMotion}">${circle(game.ball, 'soccer-ball-halo', '.18')}${circle(game.ball, 'soccer-ball', '.18')}</g>
    </svg>${targets}</div>`;
}

function renderPanel(game, index, openColorSelectors, gameOver) {
  const active = !game.done && game.turn === index;
  const bounce = active && game.bounced;
  const statusKey = bounce
    ? 'soccer.bounce'
    : game.replaying
      ? 'replay.reviewing'
      : game.done
        ? 'game.finalBoard'
        : active
          ? 'game.yourTurn'
          : 'game.waiting';
  const status = gameOver
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small${bounce ? ' data-soccer-bounce' : ''}>${t(statusKey)}</small>`;
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'soccer-toggle-color',
    colorDataAttribute: 'data-soccer-color',
    selectorId: `soccer-color-selector-${index}`,
    statusHtml: status,
    activeStyle: activeBorderStyle(game.players[index].color),
  });
}

function renderResult(game) {
  const reason =
    game.reason === 'goal' && game.moves.at(-1).player !== game.winner ? 'ownGoal' : game.reason;
  const faces = [1, 0].map((index) => {
    const resultKey = game.winner === index ? 'win' : 'loss';
    const rival = displayPlayerName(game.players[1 - index]);
    return { index, resultKey, message: t(`soccer.result.${reason}.${resultKey}`, { rival }) };
  });
  return renderResultDialog(faces, {
    canReplay: game.moves.length > 0,
    rematchAction: 'paper-soccer-rematch',
    menuAction: 'paper-soccer-menu',
  });
}

export function renderPaperSoccerGame(
  game,
  settings,
  openColorSelectors,
  { gameOver = false, animate = false, replay = null } = {},
) {
  const options =
    game.done || replay
      ? '<div class="soccer-tools-space" aria-hidden="true"></div>'
      : renderGameOptionsControl(settings, {
          gameId: gameIds.paperSoccer,
          faceTop: game.turn === 1,
        });
  const replayControls = replay ? renderReplayControls(replay, { placement: 'center' }) : '';
  return `<div class="game soccer-game${replay ? ' soccer-replay' : ''}">${renderPanel(game, 1, openColorSelectors, gameOver)}<div class="boardwrap">${renderBoard(game, animate)}</div>${renderPanel(game, 0, openColorSelectors, gameOver)}${replay ? replayControls : options}${gameOver ? renderResult(game) : ''}</div>`;
}

export function renderPaperSoccerMenu(active, settings) {
  return renderGameMenu(gameIds.paperSoccer, active, settings);
}

export function renderPaperSoccerPlayers(store) {
  return renderRankedPlayers(
    gameIds.paperSoccer,
    rankMatchPlayers(store.players, store.games.paperSoccer.history, getLocale()),
  );
}

export function renderPaperSoccerPlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  if (!player) return null;
  const stats = matchPlayerStats(store.games.paperSoccer.history, id);
  const rows = stats.rows
    .slice()
    .reverse()
    .map((entry) => {
      const opponent = entry.players.find((candidate) => candidate.id !== id);
      const outcome = t(entry.winnerId === id ? 'players.result.win' : 'players.result.loss');
      return `<article>${escapeHtml(displayPlayerName(opponent))} · ${outcome}<br><small>${formatDate(entry.date)} · ${t(`soccer.result.${entry.reason}`)}</small></article>`;
    })
    .join('');
  const rate = stats.rows.length ? Math.round((stats.wins / stats.rows.length) * 100) : 0;
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', stats.wins)} · ${plural('players.losses', stats.losses)}<br>${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${rows}</div><button data-action="paper-soccer-players">${t('common.back')}</button>`;
}

const diagrams = {
  move: `<path class="soccer-grid" d="M1 0v4m1-4v4m1-4v4M0 1h4m-4 1h4m-4 1h4"/>${segment([1, 3], [2, 2], 'soccer-move')}${circle([2, 2], 'soccer-ball', '.17')}${circle([3, 1], 'soccer-option', '.12')}${circle([2, 1], 'soccer-option', '.12')}${circle([3, 2], 'soccer-option', '.12')}`,
  bounce: `${segment([1, 1], [2, 2], 'soccer-example-previous')}${segment([2, 2], [3, 1], 'soccer-example-previous')}${segment([3, 1], [3, 2], 'soccer-example-previous')}${segment([3, 2], [2, 2], 'soccer-move')}<path class="soccer-option" d="m2 1.74.26.26-.26.26-.26-.26Z"/>${circle([2, 2], 'soccer-ball', '.12')}`,
  goal: `<path class="soccer-wall" d="M0 1h1V0h2v1h1"/>${segment([3, 2], [2, 1], 'soccer-example-previous')}${segment([2, 1], [2, 0], 'soccer-move')}${circle([2, 0], 'soccer-ball', '.17')}`,
  corner: `<path class="soccer-wall" d="M0 2V0h2"/>${segment([1, 1], [0, 0], 'soccer-move')}${circle([0, 0], 'soccer-ball', '.17')}`,
};

export function renderPaperSoccerRules() {
  const steps = Object.entries(diagrams)
    .map(
      ([key, diagram]) =>
        `<article class="rules-step"><div class="rules-illustration"><svg class="soccer-rule-diagram" viewBox="-.45 -.45 4.9 ${key === 'move' ? 4.9 : 2.9}" aria-hidden="true" focusable="false">${diagram}</svg></div><div class="rules-copy"><h3>${t(`soccer.rules.${key}.title`)}</h3><p>${t(`soccer.rules.${key}.body`)}</p></div></article>`,
    )
    .join('');
  return `<section class="static-page rules-page"><header><h2>${t('menu.rules')}</h2><p class="rules-tagline">${t('soccer.rules.objective')}</p></header><div class="rules-steps">${steps}</div><button data-action="paper-soccer-menu">${t('common.back')}</button></section>`;
}
