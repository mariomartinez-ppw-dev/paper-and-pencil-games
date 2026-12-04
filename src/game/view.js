import { colorNames, palette } from '../constants.js';
import { displayPlayerInitials, displayPlayerName, formatNumber, t } from '../i18n.js';
import { contrast, escapeHtml } from '../utils.js';

function initials(player) {
  return displayPlayerInitials(player);
}

function renderBoard(game) {
  const step = 84;
  const margin = 22;
  const end = margin + (game.n - 1) * step;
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
        const path = `M${x} ${y} Q${(x + x2) / 2 + (direction === 'v' ? 1.5 : 0)} ${(y + y2) / 2 + (direction === 'h' ? -1.5 : 0)} ${x2} ${y2}`;
        svg += `<path d="${path}" stroke="${color}" stroke-width="${taken ? 6 : 1.5}" stroke-linecap="round" stroke-dasharray="${taken ? 'none' : '2 7'}" opacity="${taken ? 1 : 0.38}" fill="none"/>`;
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

function renderPanel(game, index, openColorSelectors) {
  const player = game.players[index];
  const playerName = escapeHtml(displayPlayerName(player));
  const status = t(
    game.done ? 'game.finalScore' : game.turn === index ? 'game.yourTurn' : 'game.waiting',
  );
  const active = !game.done && game.turn === index ? 'active' : '';
  const selectorOpen = !game.done && openColorSelectors.has(index);
  const colorControl = game.done
    ? `<span class="chip" style="background:${player.color}" aria-hidden="true"></span>`
    : `<button class="color-trigger" data-action="toggle-color" data-i="${index}" aria-label="${t('game.changeColor', { player: playerName })}" aria-expanded="${selectorOpen}" aria-controls="color-selector-${index}"><span class="chip" style="background:${player.color}" aria-hidden="true"></span></button>`;
  return `<div class="player ${index ? 'top' : 'bottom'} ${active} ${selectorOpen ? 'color-open' : ''}"><div class="player-details"><div class="player-name">${colorControl}<span>${playerName}</span></div><small>${status}</small></div><span class="score">${formatNumber(game.scores[index])}</span>${selectorOpen ? renderColorSelector(game, index) : ''}</div>`;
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
  const [firstScore, secondScore] = game.scores;
  const winner = firstScore === secondScore ? -1 : firstScore > secondScore ? 0 : 1;
  const result =
    winner < 0
      ? t('game.draw')
      : t('game.winner', { player: escapeHtml(displayPlayerName(game.players[winner])) });
  const score = `${escapeHtml(displayPlayerName(game.players[0]))} ${formatNumber(firstScore)} — ${formatNumber(secondScore)} ${escapeHtml(displayPlayerName(game.players[1]))}`;
  return `<div class="game game-over">${renderPanel(game, 1, new Set())}<div class="boardwrap">${renderBoard(game)}</div>${renderPanel(game, 0, new Set())}<div class="tools"><button class="result-summary" data-action="show-result" aria-haspopup="dialog" aria-controls="game-result"><strong>${result}</strong><small>${t('game.showResult')}</small></button></div><dialog id="game-result" class="floating-window game-result" aria-labelledby="game-result-title" aria-describedby="game-result-score"><div class="game-result-card"><p class="note">${t('game.over')}</p><h2 id="game-result-title" class="result">${result}</h2><p id="game-result-score">${score}</p><div class="game-result-actions"><button data-action="view-final-board" autofocus>${t('game.viewFinalBoard')}</button><button data-action="rematch">${t('game.rematch')}</button><button data-action="menu">${t('game.menu')}</button></div></div></dialog></div>`;
}
