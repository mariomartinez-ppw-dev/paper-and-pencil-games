import { rankedTicTacToePlayers, ticTacToePlayerStats } from '../../state/app-store.js';
import { colorNames, palette } from '../../constants.js';
import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { contrast, escapeHtml } from '../../utils.js';
import { renderPaperDetails } from '../../screens/menu.js';

const playerBorderPath =
  'M15.5 2h16.7c5 .2 12.7 1 19.1.7 4.3.5 8.6-.3 13 .3 6.1 0 12.3-1 18.4-.7 5.9.4 10.1.5 17.6.4 7.4-.5 10.7 0 10.2 7.3q-.3 9-.1 16c0 8.7 1.3 25-.6 27.6-3 3.8-10 1-14.3 1.2-4-.2-9.6 1-13.5 0-5-.7-8.3.7-13.2.3-5 0-9.7-.8-14.5.3a64 64 0 0 1-19.2-.5c-5.9-.9-10 0-15.9-.1-4.7 0-15 1.8-16.6 0S2.2 43 2.2 39.1c-.4-9.2-.5-15.6.1-24.8.1-1.6-1.1-8.4 0-10.2C4.7.5 11.6 2.5 15.5 2';

function activeBorderStyle(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112.6 57.5"><path fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="${playerBorderPath}"/></svg>`;
  return `--player-border:url('data:image/svg+xml,${encodeURIComponent(svg).replaceAll("'", '%27')}')`;
}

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
  return `<svg class="ttt-mark" viewBox="0 0 100 100" style="color:${color}" aria-hidden="true">${paths}</svg>`;
}

function renderGrid() {
  return '<svg class="ttt-grid" viewBox="0 0 300 300" aria-hidden="true"><path d="M100 7C102 69 98 129 100 191C102 230 98 267 100 293"/><path d="M200 7C198 65 202 130 200 190C198 231 202 268 200 293"/><path d="M7 100C68 98 130 102 191 100C232 98 267 102 293 100"/><path d="M7 200C66 202 130 198 190 200C231 202 267 198 293 200"/></svg>';
}

function renderColorSelector(game, index) {
  const player = game.players[index];
  const opponentColor = game.players[1 - index].color.toLowerCase();
  const swatches = palette
    .filter((color) => color.toLowerCase() !== opponentColor)
    .map((color) => {
      const colorIndex = palette.indexOf(color);
      const selected = player.color.toLowerCase() === color.toLowerCase();
      return `<button class="color-option" style="background:${color};color:${contrast(color)}" aria-label="${t(`color.${colorNames[colorIndex]}`)}" aria-pressed="${selected}" data-ttt-game-color="${color}" data-i="${index}">${selected ? '✓' : ''}</button>`;
    })
    .join('');

  return `<div id="ttt-color-selector-${index}" class="floating-window color-selector" role="dialog" aria-label="${t('game.chooseColor')}"><div class="color-selector-header"><p>${t('game.chooseColor')}</p><button class="color-selector-close" data-action="toggle-tic-tac-toe-color" data-i="${index}" aria-label="${t('game.closeColor')}">×</button></div><div class="color-options">${swatches}</div></div>`;
}

function renderPanel(game, session, index, openColorSelectors, showResultControl = false) {
  const player = game.players[index];
  const playerName = escapeHtml(displayPlayerName(player));
  const active = !game.done && game.turn === index;
  const status = t(game.done ? 'ticTacToe.finalScore' : active ? 'game.yourTurn' : 'game.waiting');
  const resultControl = showResultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${status}</small>`;
  const style = active ? ` style="${activeBorderStyle(player.color)}"` : '';
  const selectorOpen = !game.done && openColorSelectors.has(index);
  const colorControl = game.done
    ? `<span class="chip" style="background:${player.color}" aria-hidden="true"></span>`
    : `<button class="color-trigger" data-action="toggle-tic-tac-toe-color" data-i="${index}" aria-label="${t('game.changeColor', { player: playerName })}" aria-expanded="${selectorOpen}" aria-controls="ttt-color-selector-${index}"><span class="chip" style="background:${player.color}" aria-hidden="true"></span></button>`;
  return `<div class="player ttt-player ${index ? 'top' : 'bottom'} ${active ? 'active' : ''} ${selectorOpen ? 'color-open' : ''}"${style}><div class="player-details"><div class="player-name">${colorControl}<span>${playerName}</span><strong class="ttt-player-mark" aria-label="${t('ticTacToe.symbol', { symbol: markFor(game, index) })}">${markFor(game, index)}</strong></div>${resultControl}</div><span class="ttt-score" aria-label="${plural('players.wins', sessionWins(session, player))}"><strong>${formatNumber(sessionWins(session, player))}</strong><small>${t('ticTacToe.winsLabel')}</small></span>${selectorOpen ? renderColorSelector(game, index) : ''}</div>`;
}

function winningLine(game) {
  if (!game.winningLine) return '';
  const first = game.winningLine[0];
  const last = game.winningLine[2];
  const point = (cell) => ({ x: (cell % 3) * 100 + 50, y: Math.floor(cell / 3) * 100 + 50 });
  const start = point(first);
  const end = point(last);
  const color = game.players[game.winner].color;
  return `<svg class="ttt-winning-line" viewBox="0 0 300 300" aria-hidden="true"><path d="M${start.x} ${start.y} Q${(start.x + end.x) / 2 + 2} ${(start.y + end.y) / 2 - 3} ${end.x} ${end.y}" stroke="${color}"/></svg>`;
}

function renderBoard(game) {
  const cells = game.board
    .map((player, cell) => {
      const row = Math.floor(cell / 3) + 1;
      const column = (cell % 3) + 1;
      const disabled = game.done || player !== null;
      const label =
        player === null
          ? t('ticTacToe.emptyCell', { row: formatNumber(row), column: formatNumber(column) })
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

function renderResult(game, session) {
  const faces = [1, 0]
    .map((index) => {
      const player = game.players[index];
      const result = game.winner === null ? 'draw' : game.winner === index ? 'win' : 'loss';
      return `<section class="result-face ${index ? 'top' : 'bottom'}" aria-labelledby="game-result-title-${index}"><p class="result-player"><span class="chip" style="background:${player.color}" aria-hidden="true"></span>${escapeHtml(displayPlayerName(player))} · ${markFor(game, index)}</p><h2 id="game-result-title-${index}" class="result">${t(`game.result.${result}`)}</h2><dl class="result-scores"><div><dt>${t('ticTacToe.sessionWins')}</dt><dd>${formatNumber(sessionWins(session, player))}</dd></div><div><dt>${plural('players.draws', session.draws ?? 0)}</dt><dd>${formatNumber(session.draws ?? 0)}</dd></div></dl><div class="game-result-actions"><button data-action="view-final-board" data-result-action data-i="${index}">${t('game.viewFinalBoard')}</button><button data-action="tic-tac-toe-rematch" data-result-action data-i="${index}">${t('game.rematch')}</button><button data-action="tic-tac-toe-menu" data-result-action data-i="${index}">${t('ticTacToe.menu')}</button></div></section>`;
    })
    .join('');
  return `<dialog id="game-result" class="floating-window game-result" aria-label="${t('game.over')}" tabindex="-1"><div class="game-result-layout">${faces}</div></dialog>`;
}

export function renderTicTacToeGame(
  game,
  session,
  gameOver = false,
  openColorSelectors = new Set(),
) {
  const options = game.done
    ? ''
    : `<div class="tools"><button class="game-options-trigger" data-action="tic-tac-toe-menu">${t('ticTacToe.menu')}</button></div>`;
  return `<div class="game ttt-game">${renderPanel(game, session, 1, openColorSelectors, gameOver)}<div class="boardwrap ttt-boardwrap">${renderBoard(game)}<p class="ttt-draws">${t('ticTacToe.sessionDrawScore', { count: formatNumber(session.draws ?? 0) })}</p></div>${renderPanel(game, session, 0, openColorSelectors, gameOver)}${options}${gameOver ? renderResult(game, session) : ''}</div>`;
}

export function renderTicTacToeMenu(hasActiveGame, random = Math.random) {
  return `<div class="center menu-page">${renderPaperDetails(random)}<h1>Tic-Tac-Toe</h1><p class="game-alias">${t('catalog.ticTacToe.subtitle')}</p><p class="note">${t('ticTacToe.tagline')}</p><div class="menu">${hasActiveGame ? `<button data-action="tic-tac-toe-resume">${t('menu.resume')}</button>` : ''}<button data-action="tic-tac-toe-new">${t('menu.new')}</button><button data-action="tic-tac-toe-players">${t('menu.players')}</button><button data-action="tic-tac-toe-rules">${t('menu.rules')}</button><button data-action="catalog">${t('menu.catalog')}</button></div></div>`;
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
  const board = (content) => `<div class="ttt-rules-board" aria-hidden="true">${content}</div>`;
  return `<div class="static-page rules-page"><header><h2>${t('ticTacToe.rules.title')}</h2><p class="rules-tagline">${t('ticTacToe.rules.tagline')}</p></header><div class="rules-steps"><article class="rules-step"><div class="rules-illustration">${board('<b>X</b><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>')}</div><div class="rules-copy"><h3><span>1.</span> ${t('ticTacToe.rules.turn.title')}</h3><p>${t('ticTacToe.rules.turn.body')}</p></div></article><article class="rules-step"><div class="rules-illustration">${board('<b>X</b><i>O</i><i></i><i></i><b>X</b><i>O</i><i></i><i></i><b>X</b>')}</div><div class="rules-copy"><h3><span>2.</span> ${t('ticTacToe.rules.win.title')}</h3><p>${t('ticTacToe.rules.win.body')}</p></div></article><article class="rules-step"><div class="rules-illustration">${board('<b>X</b><i>O</i><b>X</b><b>X</b><i>O</i><i>O</i><i>O</i><b>X</b><b>X</b>')}</div><div class="rules-copy"><h3><span>3.</span> ${t('ticTacToe.rules.draw.title')}</h3><p>${t('ticTacToe.rules.draw.body')}</p></div></article></div><button data-action="tic-tac-toe-menu">${t('common.back')}</button></div>`;
}
