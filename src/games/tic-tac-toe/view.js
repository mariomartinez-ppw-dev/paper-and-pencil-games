import { palette } from '../../constants.js';
import { renderGameOptionsControl } from '../../game/view.js';
import { pencilStrokeAttributes } from '../../game/stroke.js';
import { rankedTicTacToePlayers, ticTacToePlayerStats } from '../../state/app-store.js';
import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { escapeHtml } from '../../utils.js';
import {
  renderPlayerPanel,
  renderReplayControls,
  renderResultDialog,
  turnCueAttributes,
} from '../../game/shared-view.js';
import { renderGameMenu } from '../../screens/menu.js';
import { renderIllustratedRules } from '../../screens/rules.js';
import { gameIds } from '../registry.js';

function markFor(game, player) {
  return game.xPlayer === player ? 'X' : 'O';
}

function sessionWins(session, player) {
  const index = session?.playerIds?.indexOf(player.id) ?? -1;
  return index < 0 ? 0 : (session.wins[index] ?? 0);
}

function renderMark(symbol, color) {
  const paths =
    symbol === 'X'
      ? '<path d="M21 20C38 36 60 61 80 80"/><path d="M80 19C62 38 39 62 20 81"/>'
      : '<path d="M51 18C31 15 18 30 18 50C18 70 31 83 50 82C70 81 82 67 82 48C81 29 69 17 51 18Z"/>';
  return `<svg class="ttt-mark" viewBox="0 0 100 100" stroke="${color}" ${pencilStrokeAttributes} fill="none" aria-hidden="true">${paths}</svg>`;
}

function renderGrid() {
  return '<svg class="ttt-grid" viewBox="0 0 300 300" aria-hidden="true"><path d="M100 7C102 69 98 129 100 191C102 230 98 267 100 293"/><path d="M200 7C198 65 202 130 200 190C198 231 202 268 200 293"/><path d="M7 100C68 98 130 102 191 100C232 98 267 102 293 100"/><path d="M7 200C66 202 130 198 190 200C231 202 267 198 293 200"/></svg>';
}

function renderPanel(game, session, index, openColorSelectors, showResultControl = false) {
  const player = game.players[index];
  const active = !game.done && !game.replaying && game.turn === index;
  const status = t(
    game.replaying
      ? 'replay.reviewing'
      : game.done
        ? 'ticTacToe.finalScore'
        : active
          ? 'game.yourTurn'
          : 'game.waiting',
  );
  const resultControl = showResultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${status}</small>`;
  const wins = session ? sessionWins(session, player) : null;
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'toggle-tic-tac-toe-color',
    colorDataAttribute: 'data-ttt-game-color',
    selectorId: `ttt-color-selector-${index}`,
    turnFrame: true,
    statusHtml: resultControl,
    nameExtraHtml: `<strong class="ttt-player-mark" aria-label="${t('ticTacToe.symbol', { symbol: markFor(game, index) })}">${markFor(game, index)}</strong>`,
    trailingHtml:
      wins === null
        ? ''
        : `<span class="ttt-score" aria-label="${plural('players.wins', wins)}"><strong>${formatNumber(wins)}</strong><small>${t('ticTacToe.winsLabel')}</small></span>`,
    className: 'ttt-player',
  });
}

function winningLine(game) {
  if (!game.winningLine) return '';
  const first = game.winningLine[0];
  const last = game.winningLine[2];
  const point = (cell) => ({ x: (cell % 3) * 100 + 50, y: Math.floor(cell / 3) * 100 + 50 });
  const start = point(first);
  const end = point(last);
  const color = game.players[game.winner].color;
  return `<svg class="ttt-winning-line" viewBox="0 0 300 300" stroke="${color}" ${pencilStrokeAttributes} fill="none" aria-hidden="true"><path d="M${start.x} ${start.y} Q${(start.x + end.x) / 2 + 2} ${(start.y + end.y) / 2 - 3} ${end.x} ${end.y}"/></svg>`;
}

function renderBoard(game) {
  const cells = game.board
    .map((player, cell) => {
      const row = Math.floor(cell / 3) + 1;
      const column = (cell % 3) + 1;
      const disabled = game.done || game.replaying || player !== null;
      const label =
        player === null
          ? t('game.emptyCell', { row: formatNumber(row), column: formatNumber(column) })
          : t('ticTacToe.markedCell', {
              row: formatNumber(row),
              column: formatNumber(column),
              symbol: markFor(game, player),
              player: displayPlayerName(game.players[player]),
            });
      const mark =
        player === null ? '' : renderMark(markFor(game, player), game.players[player].color);
      return `<button class="ttt-cell" data-cell="${cell}" aria-label="${escapeHtml(label)}" ${disabled ? 'disabled' : ''}>${mark}</button>`;
    })
    .join('');
  return `<div class="ttt-board" role="group" aria-label="${t(game.done ? 'game.finalBoard' : 'ticTacToe.board')}">${renderGrid()}${cells}${winningLine(game)}</div>`;
}

function renderResult(game) {
  const faces = [1, 0].map((index) => {
    const result = game.winner === null ? 'draw' : game.winner === index ? 'win' : 'loss';
    return {
      index,
      resultKey: result,
    };
  });
  return renderResultDialog(faces, {
    canReplay: Array.isArray(game.moves) && game.moves.length > 0,
    rematchAction: 'tic-tac-toe-rematch',
    menuAction: 'tic-tac-toe-menu',
  });
}

export function renderTicTacToeGame(
  game,
  session,
  gameOver = false,
  openColorSelectors = new Set(),
  replayState = null,
  settings,
) {
  const reviewing = game.done || game.replaying;
  const options = reviewing
    ? ''
    : renderGameOptionsControl(settings, { gameId: gameIds.ticTacToe });
  const reviewSession = reviewing ? session : null;
  const draws = reviewSession
    ? `<p class="ttt-draws">${t('ticTacToe.sessionDrawScore', { count: formatNumber(reviewSession.draws ?? 0) })}</p>`
    : '';
  const replayControls = replayState ? renderReplayControls(replayState) : '';
  return `<div class="game ttt-game${replayState ? ' replay-mode' : ''}">${renderPanel(game, reviewSession, 1, openColorSelectors, gameOver)}<div class="boardwrap ttt-boardwrap"${turnCueAttributes(game, gameIds.ticTacToe)}>${renderBoard(game)}${draws}${replayControls}</div>${renderPanel(game, reviewSession, 0, openColorSelectors, gameOver)}${options}${gameOver ? renderResult(game) : ''}</div>`;
}

export function renderTicTacToeMenu(hasActiveGame, random, settings) {
  return renderGameMenu(gameIds.ticTacToe, hasActiveGame, settings, random);
}

export function renderTicTacToePlayers(store) {
  const ranked = rankedTicTacToePlayers(store, getLocale());
  const content = ranked.length
    ? ranked
        .map(
          ({ player, stats }) =>
            `<button data-ttt-player="${escapeHtml(player.id)}">${escapeHtml(displayPlayerName(player))}<br><small>${plural('players.wins', stats.wins)} · ${plural('players.games', stats.rows.length)} · ${plural('players.draws', stats.draws)}</small></button>`,
        )
        .join('')
    : `<p>${t('players.empty')}</p>`;
  return `<h2>${t('players.title')}</h2><div class="history">${content}</div><button data-action="tic-tac-toe-menu">${t('common.back')}</button>`;
}

export function renderTicTacToePlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  if (!player) return null;
  const stats = ticTacToePlayerStats(store, id);
  const history = stats.rows
    .slice()
    .reverse()
    .map((entry) => {
      const opponent = entry.players.find((candidate) => candidate.id !== id);
      const result = !entry.winnerId ? 'draw' : entry.winnerId === id ? 'win' : 'loss';
      return `<article>${escapeHtml(displayPlayerName(opponent))} · ${t(`players.result.${result}`)}<br><small>${formatDate(entry.date)} · ${entry.xPlayerId === id ? 'X' : 'O'}</small></article>`;
    })
    .join('');
  const rate = stats.rows.length ? Math.round((stats.wins / stats.rows.length) * 100) : 0;
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', stats.wins)} · ${plural('players.losses', stats.losses)} · ${plural('players.draws', stats.draws)}<br>${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${history}</div><button data-action="tic-tac-toe-players">${t('common.back')}</button>`;
}

export function renderTicTacToeRules() {
  const winningLine =
    '<path class="rules-stroke ttt-rules-winning-line" d="M.14 1.5Q1.45 1.49 2.86 1.5"/>';
  const symbols = {
    X: [
      'M-.2-.2Q-.015-.036 .2 .2M.2-.2Q.036-.02-.2 .2',
      'M-.2-.192Q.023-.012 .195 .2M.2-.198Q.011 .031-.2 .193',
      'M-.197-.2Q-.032 .018 .2 .193M.2-.19Q-.012-.026-.195 .2',
    ],
    O: [
      'M.006-.22C-.126-.222-.218-.135-.22 .004C-.222 .136-.125 .217-.007 .22C.129 .218 .218 .128 .22-.004C.218-.14 .131-.216 .006-.22Z',
      'M-.013-.22C-.14-.216-.225-.113-.22 .013C-.216 .148-.118 .223 .01 .22C.14 .219 .22 .119 .22-.013C.217-.146 .112-.223-.013-.22Z',
      'M.012-.219C-.118-.226-.212-.148-.22-.016C-.229 .122-.135 .213-.012 .22C.12 .222 .217 .137 .22 .009C.225-.124 .14-.208 .012-.219Z',
    ],
  };
  const steps = [
    ['turn', 'X'],
    ['win', '.O.XXX..O'],
    ['draw', 'XOXXOOOXX'],
  ];
  return renderIllustratedRules({
    className: 'tic-tac-toe-rules-page',
    objective: t('ticTacToe.rules.tagline'),
    menuAction: 'tic-tac-toe-menu',
    steps: steps.map(([key, cells], index) => {
      const marks = [...cells]
        .map((symbol, cell) => {
          const paths = symbols[symbol];
          if (!paths) return '';
          const x = (cell % 3) + 0.5;
          const y = Math.floor(cell / 3) + 0.5;
          const path = paths[(cell + index) % paths.length];
          return `<g transform="translate(${x} ${y})"><path class="rules-stroke ttt-rules-mark-${symbol.toLowerCase()}" d="${path}"/></g>`;
        })
        .join('');
      return {
        title: `${formatNumber(index + 1)}. ${t(`ticTacToe.rules.${key}.title`)}`,
        body: t(`ticTacToe.rules.${key}.body`),
        illustration: `<svg class="ttt-rules-board" style="--ttt-rule-red:${palette[7]};--ttt-rule-blue:${palette[11]}" viewBox="0 0 3 3" aria-hidden="true" focusable="false"><path class="rabbit-grid ttt-rules-grid" d="M1 .06Q.928 1.46 1 2.94M2 .06Q2.082 1.55 2 2.94M.06 1Q1.55 .928 2.94 1M.06 2Q1.46 2.069 2.94 2"/>${key === 'win' ? winningLine : ''}${marks}</svg>`,
      };
    }),
  });
}
