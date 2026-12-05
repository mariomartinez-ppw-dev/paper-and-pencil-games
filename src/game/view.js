import { colorNames, palette } from '../constants.js';
import { displayPlayerInitials, displayPlayerName, formatNumber, t } from '../i18n.js';
import { contrast, escapeHtml } from '../utils.js';

const playerBorderPath =
  'M15.5 2h16.7c5 .2 12.7 1 19.1.7 4.3.5 8.6-.3 13 .3 6.1 0 12.3-1 18.4-.7 5.9.4 10.1.5 17.6.4 7.4-.5 10.7 0 10.2 7.3q-.3 9-.1 16c0 8.7 1.3 25-.6 27.6-3 3.8-10 1-14.3 1.2-4-.2-9.6 1-13.5 0-5-.7-8.3.7-13.2.3-5 0-9.7-.8-14.5.3a64 64 0 0 1-19.2-.5c-5.9-.9-10 0-15.9-.1-4.7 0-15 1.8-16.6 0S2.2 43 2.2 39.1c-.4-9.2-.5-15.6.1-24.8.1-1.6-1.1-8.4 0-10.2C4.7.5 11.6 2.5 15.5 2';

function activeBorderStyle(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112.6 57.5"><path fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="${playerBorderPath}"/></svg>`;
  const encodedSvg = encodeURIComponent(svg).replaceAll("'", '%27');
  return `--player-border:url('data:image/svg+xml,${encodedSvg}')`;
}

function initials(player) {
  return displayPlayerInitials(player);
}

function renderBoard(game) {
  const step = 84;
  const margin = 22;
  const end = margin + (game.n - 1) * step;
  const showLastMove = !game.done && Object.keys(game.edges).length >= 6;
  let svg = '';

  for (let row = 0; row < game.n - 1; row++) {
    for (let column = 0; column < game.n - 1; column++) {
      const key = `${row}-${column}`;
      if (key in game.boxes) {
        const player = game.players[game.boxes[key]];
        const x = margin + column * step;
        const y = margin + row * step;
        const fillPath = `M${x - 1} ${y + 1} Q${x + step / 2} ${y - 1} ${x + step + 1} ${y} L${x + step} ${y + step + 1} Q${x + step / 2} ${y + step - 1} ${x - 1} ${y + step} Z`;
        svg += `<g><path d="${fillPath}" fill="${player.color}" opacity=".85"/><text x="${x + 42}" y="${y + 49}" text-anchor="middle" fill="${contrast(player.color)}" font-size="26" font-style="italic" transform="rotate(${game.boxes[key] ? 180 : 0} ${x + 42} ${y + 42})">${escapeHtml(initials(player))}</text></g>`;
      }
    }
  }

  for (const direction of ['h', 'v']) {
    for (let row = 0; row < game.n - (direction === 'v'); row++) {
      for (let column = 0; column < game.n - (direction === 'h'); column++) {
        const x = margin + column * step;
        const y = margin + row * step;
        const x2 = x + (direction === 'h' ? step : 0);
        const y2 = y + (direction === 'v' ? step : 0);
        const key = game.key(direction, row, column);
        const taken = key in game.edges;
        const color = taken ? game.players[game.edges[key]].color : 'var(--edge)';
        const controlX = (x + x2) / 2 + (direction === 'v' ? 1.5 : 0);
        const controlY = (y + y2) / 2 + (direction === 'h' ? -1.5 : 0);
        const path = `M${x} ${y} Q${controlX} ${controlY} ${x2} ${y2}`;
        const isLastMove = taken && showLastMove && key === game.lastMove;
        if (isLastMove) {
          const wobblePaths = [0, 2, -2, 1, 0]
            .map((offset) =>
              direction === 'h'
                ? `M${x} ${y} Q${controlX} ${controlY + offset} ${x2} ${y2}`
                : `M${x} ${y} Q${controlX + offset} ${controlY} ${x2} ${y2}`,
            )
            .join(';');
          svg += `<path class="last-move-outline" d="${path}" stroke="var(--ink)" stroke-width="12" stroke-linecap="round" stroke-dasharray="3 4" fill="none" pointer-events="none" data-last-move-outline/>`;
          svg += `<path d="${path}" stroke="${color}" stroke-width="6" stroke-linecap="round" fill="none" data-last-move data-wobble-paths="${wobblePaths}"/>`;
        } else {
          svg += `<path d="${path}" stroke="${color}" stroke-width="${taken ? 6 : 1.5}" stroke-linecap="round" stroke-dasharray="${taken ? 'none' : '2 7'}" opacity="${taken ? 1 : 0.38}" fill="none"/>`;
        }
        if (!taken && !game.done) {
          const hitArea =
            direction === 'h' ? `M${x + 16} ${y} H${x2 - 16}` : `M${x} ${y + 16} V${y2 - 16}`;
          const lineLabel = t(direction === 'h' ? 'game.horizontalLine' : 'game.verticalLine', {
            row: formatNumber(row + 1),
            column: formatNumber(column + 1),
          });
          svg += `<path class="edgehit" d="${hitArea}" stroke="transparent" stroke-width="40" stroke-linecap="round" fill="none" tabindex="0" role="button" aria-label="${lineLabel}" data-edge="${key}"/>`;
        }
      }
    }
  }

  for (let row = 0; row < game.n; row++) {
    for (let column = 0; column < game.n; column++) {
      const rotation = ((row * 17 + column * 11) % 24) - 12;
      const x = margin + column * step;
      const y = margin + row * step;
      svg += `<path d="M-5.2-1.2C-4.9-4-2.7-5.4.4-5.2 3.5-5 5.2-2.8 5.1.3 5 3.4 2.8 5.2-.4 5.1-3.5 5-5.4 2-5.2-1.2Z" fill="var(--ink)" transform="translate(${x} ${y}) rotate(${rotation})" pointer-events="none"/>`;
    }
  }
  return `<svg class="board" viewBox="0 0 ${end + margin} ${end + margin}" aria-label="${t(game.done ? 'game.finalBoard' : 'game.board')}">${svg}</svg>`;
}

function renderColorSelector(game, index) {
  const player = game.players[index];
  const opponentColor = game.players[1 - index].color.toLowerCase();
  const swatches = palette
    .filter((color) => color.toLowerCase() !== opponentColor)
    .map((color) => {
      const colorIndex = palette.indexOf(color);
      const selected = player.color.toLowerCase() === color.toLowerCase();
      return `<button class="color-option" style="background:${color};color:${contrast(color)}" aria-label="${t(`color.${colorNames[colorIndex]}`)}" aria-pressed="${selected}" data-game-color="${color}" data-i="${index}">${selected ? '✓' : ''}</button>`;
    })
    .join('');

  return `<div id="color-selector-${index}" class="floating-window color-selector" role="dialog" aria-label="${t('game.chooseColor')}"><div class="color-selector-header"><p>${t('game.chooseColor')}</p><button class="color-selector-close" data-action="toggle-color" data-i="${index}" aria-label="${t('game.closeColor')}">×</button></div><div class="color-options">${swatches}</div></div>`;
}

function renderPanel(game, index, openColorSelectors, showResultControl = false) {
  const player = game.players[index];
  const playerName = escapeHtml(displayPlayerName(player));
  const status = t(
    game.done ? 'game.finalScore' : game.turn === index ? 'game.yourTurn' : 'game.waiting',
  );
  const active = !game.done && game.turn === index ? 'active' : '';
  const activeStyle = active ? ` style="${activeBorderStyle(player.color)}"` : '';
  const selectorOpen = !game.done && openColorSelectors.has(index);
  const colorControl = game.done
    ? `<span class="chip" style="background:${player.color}" aria-hidden="true"></span>`
    : `<button class="color-trigger" data-action="toggle-color" data-i="${index}" aria-label="${t('game.changeColor', { player: playerName })}" aria-expanded="${selectorOpen}" aria-controls="color-selector-${index}"><span class="chip" style="background:${player.color}" aria-hidden="true"></span></button>`;
  const resultControl = showResultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${status}</small>`;
  return `<div class="player ${index ? 'top' : 'bottom'} ${active} ${selectorOpen ? 'color-open' : ''}"${activeStyle}><div class="player-details"><div class="player-name">${colorControl}<span>${playerName}</span></div>${resultControl}</div><span class="score">${formatNumber(game.scores[index])}</span>${selectorOpen ? renderColorSelector(game, index) : ''}</div>`;
}

export function renderGameOptions(settings, hasMoves = false) {
  const restart = hasMoves
    ? `<button class="danger-action" data-action="request-restart">${t('game.restart')}</button>`
    : '';
  return `<div class="game-options-card"><h2 id="game-options-title">${t('game.options')}</h2><p class="note">${t('game.paused')}</p><div class="game-options-actions"><button data-action="close-game-options" autofocus>${t('game.resume')}</button><button data-action="mute" aria-pressed="${settings.sound}">${t('game.pencilSound', { state: t(settings.sound ? 'common.on' : 'common.off') })}</button><button data-action="amb" aria-pressed="${settings.ambient}">${t('game.classroom', { state: t(settings.ambient ? 'common.on' : 'common.off') })}</button><button data-action="pause">${t('game.mainMenu')}</button>${restart}</div></div>`;
}

function renderRestartPlayer(player, index, approvals) {
  const approved = approvals.has(index);
  return `<button class="restart-player ${index ? 'top' : 'bottom'}" data-action="confirm-restart" data-i="${index}" ${approved ? 'disabled' : ''}><span><span class="chip" style="background:${player.color}"></span>${escapeHtml(displayPlayerName(player))}</span><small>${t(approved ? 'game.restartConfirmed' : 'game.confirmRestart')}</small></button>`;
}

export function renderRestartConfirmation(game, approvals = new Set()) {
  const remaining = 2 - approvals.size;
  const status = t(remaining === 2 ? 'game.bothConfirm' : 'game.waitingOther');
  return `<div class="game-options-card restart-confirmation">${renderRestartPlayer(game.players[1], 1, approvals)}<div class="restart-confirmation-copy"><h2 id="game-options-title">${t('game.restartTitle')}</h2><p>${t('game.restartWarning')}</p><p class="note" role="status" aria-live="polite">${status}</p><button data-action="cancel-restart" autofocus>${t('game.keepPlaying')}</button></div>${renderRestartPlayer(game.players[0], 0, approvals)}</div>`;
}

export function renderGame(
  game,
  settings,
  message = '',
  player = 0,
  openColorSelectors = new Set(),
) {
  const toast = message
    ? `<div class="toast" role="status" aria-live="polite"><div class="toast-message ${player ? 'top' : 'bottom'}">${escapeHtml(message)}</div></div>`
    : '';
  const options = game.done
    ? ''
    : `<div class="tools"><button class="game-options-trigger" data-action="open-game-options" aria-haspopup="dialog" aria-controls="game-options">${t('game.options')}</button></div><dialog id="game-options" class="game-options" aria-labelledby="game-options-title">${renderGameOptions(settings, Object.keys(game.edges).length > 0)}</dialog>`;
  return `<div class="game">${renderPanel(game, 1, openColorSelectors)}<div class="boardwrap">${renderBoard(game)}${toast}</div>${renderPanel(game, 0, openColorSelectors)}${options}</div>`;
}

export function renderGameOver(game) {
  const faces = [1, 0]
    .map((index) => {
      const playerName = escapeHtml(displayPlayerName(game.players[index]));
      const opponentName = escapeHtml(displayPlayerName(game.players[1 - index]));
      const score = game.scores[index];
      const opponentScore = game.scores[1 - index];
      const resultKey = score === opponentScore ? 'draw' : score > opponentScore ? 'win' : 'loss';
      return `<section class="result-face ${index ? 'top' : 'bottom'}" data-result-side="${index}" aria-labelledby="game-result-title-${index}"><p class="result-player"><span class="chip" style="background:${game.players[index].color}" aria-hidden="true"></span>${playerName}</p><h2 id="game-result-title-${index}" class="result">${t(`game.result.${resultKey}`)}</h2><dl class="result-scores"><div><dt>${t('game.yourScore')}</dt><dd>${formatNumber(score)}</dd></div><div><dt>${t('game.rivalScore', { player: opponentName })}</dt><dd>${formatNumber(opponentScore)}</dd></div></dl><div class="game-result-actions"><button data-action="view-final-board" data-result-action data-i="${index}">${t('game.viewFinalBoard')}</button><button data-action="rematch" data-result-action data-i="${index}">${t('game.rematch')}</button><button data-action="menu" data-result-action data-i="${index}">${t('game.menu')}</button></div></section>`;
    })
    .join('');
  return `<div class="game game-over">${renderPanel(game, 1, new Set(), true)}<div class="boardwrap">${renderBoard(game)}</div>${renderPanel(game, 0, new Set(), true)}<dialog id="game-result" class="floating-window game-result" aria-label="${t('game.over')}" tabindex="-1"><div class="game-result-layout">${faces}</div></dialog></div>`;
}
