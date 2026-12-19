import { displayPlayerInitials, displayPlayerName, formatNumber, t } from '../i18n.js';
import { contrast, escapeHtml } from '../utils.js';
import { gameIds } from '../games/registry.js';
import { renderPlayerPanel, renderReplayControls, renderResultDialog } from './shared-view.js';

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
          svg += `<path class="board-edge" d="${path}" stroke="${color}" stroke-width="${taken ? 6 : 1.5}" stroke-linecap="round" stroke-dasharray="${taken ? 'none' : '2 7'}" opacity="${taken ? 1 : 0.38}" fill="none"/>`;
        }
        if (!taken && !game.done && !game.replaying) {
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

function renderPanel(game, index, openColorSelectors, showResultControl = false) {
  const player = game.players[index];
  const status = t(
    game.replaying
      ? 'replay.reviewing'
      : game.done
        ? 'game.finalScore'
        : game.turn === index
          ? 'game.yourTurn'
          : 'game.waiting',
  );
  const resultControl = showResultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${status}</small>`;
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'toggle-color',
    colorDataAttribute: 'data-game-color',
    selectorId: `color-selector-${index}`,
    statusHtml: resultControl,
    trailingHtml: `<span class="score">${formatNumber(game.scores[index])}</span>`,
    activeStyle: activeBorderStyle(player.color),
  });
}

const gameSoundOptions = {
  [gameIds.dotsAndBoxes]: [['dotsMoveSound', 'dots.moveSounds']],
  [gameIds.ticTacToe]: [['ticTacToeMoveSound', 'game.moveAndWinSounds']],
  [gameIds.hex]: [['hexMoveSound', 'game.moveAndWinSounds']],
  [gameIds.sprouts]: [['sproutsMoveSound', 'game.moveAndWinSounds']],
  [gameIds.battleship]: [['battleshipMoveSound', 'battleship.shotSounds']],
  [gameIds.hangman]: [
    ['hangmanKeySound', 'hangman.keySound'],
    ['hangmanEffects', 'hangman.effects'],
  ],
};

export function renderOptionStateLabel(key, enabled) {
  const label = t(key);
  const state = t(enabled ? 'common.on' : 'common.off');
  return t('game.optionState', { label, state });
}

function renderGameOptionsSection({ id, title, controls }, showTitle) {
  const label = showTitle ? ` aria-labelledby="${id}"` : '';
  const heading = showTitle ? `<h3 id="${id}">${t(title)}</h3>` : '';
  return `<section class="settings-section game-options-section"${label}>${heading}${controls}</section>`;
}

export function renderGameOptions(
  settings = {},
  { gameId = gameIds.dotsAndBoxes, fromMenu = false, matchSummary = '', matchSection } = {},
) {
  const muted = settings.sound === false;
  const disabled = muted ? ' disabled aria-describedby="game-sound-disabled"' : '';
  const soundButton = (key, labelKey, enabled) =>
    `<button data-action="toggle-game-sound" data-sound-setting="${key}" data-sound-label-key="${labelKey}" aria-pressed="${enabled}"${disabled}>${renderOptionStateLabel(labelKey, enabled)}</button>`;
  const sounds = gameSoundOptions[gameId]
    .map(([key, label]) => soundButton(key, label, settings[key] ?? key !== 'hangmanEffects'))
    .join('');
  const ambience = soundButton('ambient', 'settings.ambient', Boolean(settings.ambient));
  const mutedNote = muted
    ? `<p id="game-sound-disabled" class="sound-disabled-note">${t('game.soundDisabled')}</p>`
    : '';
  const sections = [
    ...(matchSection ? [matchSection] : []),
    { id: 'game-options-sound', title: 'game.sound', controls: sounds + ambience + mutedNote },
  ];
  const controls = sections
    .map((section) => renderGameOptionsSection(section, sections.length > 1))
    .join('');
  const menuAction = gameId === gameIds.dotsAndBoxes ? 'pause' : `${gameId}-menu`;
  const resume = fromMenu
    ? ''
    : `<button data-action="close-game-options" autofocus>${t('menu.resume')}</button>`;
  return `<div class="game-options-layout">
    <div class="game-options-scroll">
      <div class="game-options-card">
        <h2 id="game-options-title">${t('game.options')}</h2>
        <div class="game-options-actions">${resume}${matchSummary}${controls}</div>
      </div>
    </div>
    <button type="button" class="game-options-exit" data-action="${fromMenu ? 'close-game-options' : menuAction}"${fromMenu && !matchSection ? ' autofocus' : ''}>${t('game.exitToMenu')}</button>
  </div>`;
}

export function renderGameOptionsTrigger({ compact = false, hasMoves = false } = {}) {
  const label = t('game.options');
  const content = compact
    ? '<svg class="game-options-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.09a2 2 0 0 1 1 1.74v.5a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/></svg>'
    : label;
  const restart = hasMoves
    ? `<button type="button" class="danger-action" data-action="request-restart" aria-haspopup="dialog" aria-controls="game-options">${t('game.restart')}</button>`
    : '';
  return `<div class="tools"><button type="button" class="game-options-trigger${compact ? ' compact' : ''}" data-action="open-game-options" aria-haspopup="dialog" aria-controls="game-options"${compact ? ` aria-label="${label}"` : ''}>${content}</button>${restart}</div>`;
}

export function renderGameOptionsDialog(settings, options = {}) {
  const orientation = options.faceTop ? ' face-top' : '';
  return `<dialog id="game-options" class="game-options${orientation}" aria-labelledby="game-options-title" data-options-game="${options.gameId ?? gameIds.dotsAndBoxes}" data-options-menu="${Boolean(options.fromMenu)}">${renderGameOptions(settings, options)}</dialog>`;
}

export function renderGameOptionsControl(settings, options = {}) {
  return `${renderGameOptionsTrigger(options)}${renderGameOptionsDialog(settings, options)}`;
}

function renderRestartPlayer(player, index, approvals) {
  const approved = approvals.has(index);
  return `<button class="restart-player ${index ? 'top' : 'bottom'}" data-action="confirm-restart" data-i="${index}" ${approved ? 'disabled' : ''}><span><span class="chip" style="background:${player.color}"></span>${escapeHtml(displayPlayerName(player))}</span><small>${t(approved ? 'game.restartConfirmed' : 'game.confirmRestart')}</small></button>`;
}

export function renderRestartConfirmation(
  game,
  approvals = new Set(),
  warningKey = 'game.restartWarning',
) {
  const remaining = 2 - approvals.size;
  const status = t(remaining === 2 ? 'game.bothConfirm' : 'game.waitingOther');
  return `<div class="game-options-card restart-confirmation">${renderRestartPlayer(game.players[1], 1, approvals)}<div class="restart-confirmation-copy"><h2 id="game-options-title">${t('game.restartTitle')}</h2><p>${t(warningKey)}</p><p class="note" role="status" aria-live="polite">${status}</p><button data-action="cancel-restart" autofocus>${t('game.keepPlaying')}</button></div>${renderRestartPlayer(game.players[0], 0, approvals)}</div>`;
}

export function renderGame(
  game,
  settings,
  message = '',
  player = 0,
  openColorSelectors = new Set(),
  replayState = null,
) {
  const toast = message
    ? `<div class="toast" role="status" aria-live="polite"><div class="toast-message ${player ? 'top' : 'bottom'}">${escapeHtml(message)}</div></div>`
    : '';
  const options =
    game.done || game.replaying
      ? ''
      : renderGameOptionsControl(settings, { hasMoves: Object.keys(game.edges).length > 0 });
  const replayControls = replayState ? renderReplayControls(replayState) : '';
  return `<div class="game${replayState ? ' replay-mode' : ''}">${renderPanel(game, 1, openColorSelectors)}<div class="boardwrap">${renderBoard(game)}${toast}${replayControls}</div>${renderPanel(game, 0, openColorSelectors)}${options}</div>`;
}

export function renderGameOver(game) {
  const faces = [1, 0].map((index) => {
    const opponentName = escapeHtml(displayPlayerName(game.players[1 - index]));
    const score = game.scores[index];
    const opponentScore = game.scores[1 - index];
    const resultKey = score === opponentScore ? 'draw' : score > opponentScore ? 'win' : 'loss';
    return {
      index,
      resultKey,
      dataAttribute: ` data-result-side="${index}"`,
      scores: [
        { label: t('game.yourScore'), value: formatNumber(score) },
        {
          label: t('game.rivalScore', { player: opponentName }),
          value: formatNumber(opponentScore),
        },
      ],
      actions: [
        { action: 'view-final-board', label: t('game.viewFinalBoard') },
        ...(Array.isArray(game.moves) && game.moves.length
          ? [{ action: 'replay-open', label: t('replay.action') }]
          : []),
        { action: 'rematch', label: t('game.rematch') },
        { action: 'menu', label: t('common.menu') },
      ],
    };
  });
  return `<div class="game game-over">${renderPanel(game, 1, new Set(), true)}<div class="boardwrap">${renderBoard(game)}</div>${renderPanel(game, 0, new Set(), true)}${renderResultDialog(faces)}</div>`;
}
