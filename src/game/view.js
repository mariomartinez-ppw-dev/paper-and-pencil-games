import { displayPlayerInitials, displayPlayerName, formatNumber, t } from '../i18n.js';
import { contrast, escapeHtml } from '../utils.js';
import { renderGameSwitcher } from './game-picker.js';
import { gameIds } from '../games/registry.js';
import {
  renderCelebration,
  renderPlayerPanel,
  renderReplayControls,
  renderResultDialog,
} from './shared-view.js';
import { pencilStrokeAttributes } from './stroke.js';

const playerBorderPath =
  'M15.5 2h16.7c5 .2 12.7 1 19.1.7 4.3.5 8.6-.3 13 .3 6.1 0 12.3-1 18.4-.7 5.9.4 10.1.5 17.6.4 7.4-.5 10.7 0 10.2 7.3q-.3 9-.1 16c0 8.7 1.3 25-.6 27.6-3 3.8-10 1-14.3 1.2-4-.2-9.6 1-13.5 0-5-.7-8.3.7-13.2.3-5 0-9.7-.8-14.5.3a64 64 0 0 1-19.2-.5c-5.9-.9-10 0-15.9-.1-4.7 0-15 1.8-16.6 0S2.2 43 2.2 39.1c-.4-9.2-.5-15.6.1-24.8.1-1.6-1.1-8.4 0-10.2C4.7.5 11.6 2.5 15.5 2';

export function activeBorderStyle(color, name = '--player-border') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112.6 57.5"><path fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="${playerBorderPath}"/></svg>`;
  const encodedSvg = encodeURIComponent(svg).replaceAll("'", '%27');
  return `${name}:url('data:image/svg+xml,${encodedSvg}')`;
}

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
        const fillPath = `M${x} ${y}h${step}v${step}h-${step}Z`;
        svg += `<g><path d="${fillPath}" fill="${player.color}" stroke="none" fill-opacity=".85"/><text x="${x + 42}" y="${y + 49}" text-anchor="middle" fill="${contrast(player.color)}" font-size="26" transform="rotate(${game.boxes[key] ? 180 : 0} ${x + 42} ${y + 42})">${escapeHtml(initials(player))}</text></g>`;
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
        const isLastMove = taken && !game.replaying && key === game.lastMove;
        const attributes = taken
          ? pencilStrokeAttributes
          : `${pencilStrokeAttributes} stroke-dasharray="2 7" opacity="0.38"`;
        svg += `<path class="board-edge${taken ? '' : ' guide'}" d="${path}" stroke="${color}" ${attributes} fill="none"${isLastMove ? ' data-last-move' : ''}/>`;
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
      const x = margin + column * step;
      const y = margin + row * step;
      svg += `<path class="pencil-dot" d="M${x} ${y}h0"/>`;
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
  [gameIds.rabbitRace]: [['rabbitRaceMoveSound', 'rabbit.moveSounds']],
  [gameIds.fourInARow]: [['fourInARowMoveSound', 'game.moveAndWinSounds']],
  [gameIds.dotsAndBoxes]: [['dotsMoveSound', 'dots.moveSounds']],
  [gameIds.ticTacToe]: [['ticTacToeMoveSound', 'game.moveAndWinSounds']],
  [gameIds.hex]: [['hexMoveSound', 'game.moveAndWinSounds']],
  [gameIds.sprouts]: [['sproutsMoveSound', 'game.moveAndWinSounds']],
  [gameIds.battleship]: [['battleshipMoveSound', 'battleship.shotSounds']],
  [gameIds.racetrack]: [['racetrackMoveSound', 'game.moveAndWinSounds']],
  [gameIds.paperSoccer]: [['paperSoccerMoveSound', 'game.moveAndWinSounds']],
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

export function renderOptionChoices({
  name,
  label,
  labelId = `${name}-label`,
  selected,
  choices,
  autofocus,
}) {
  const radios = choices
    .map(({ value, text, accessibleLabel }) => {
      const checked = value === selected;
      const ariaLabel = accessibleLabel ? ` aria-label="${escapeHtml(accessibleLabel)}"` : '';
      return `<label><input type="radio" name="${name}" value="${escapeHtml(String(value))}"${ariaLabel}${checked ? (autofocus ? ' checked autofocus' : ' checked') : ''}><span>${escapeHtml(text)}</span></label>`;
    })
    .join('');
  return `<p class="option-choices-label" id="${labelId}">${escapeHtml(label)}</p>
    <div class="option-choices" role="radiogroup" aria-labelledby="${labelId}">${radios}</div>`;
}

function renderGameOptionsSection({ id, title, controls }, showTitle) {
  const label = showTitle ? ` aria-labelledby="${id}"` : '';
  const heading = showTitle ? `<h3 id="${id}">${t(title)}</h3>` : '';
  return `<section class="settings-section game-options-section"${label}>${heading}${controls}</section>`;
}

export function renderGameOptions(
  settings = {},
  {
    gameId = gameIds.dotsAndBoxes,
    fromMenu = false,
    matchSummary = '',
    matchSection,
    activeGames,
  } = {},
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
  const matchActions = fromMenu
    ? ''
    : `<div class="game-options-match-actions">
      <button data-action="close-game-options" autofocus>${t('menu.resume')}</button>
      <button type="button" class="danger-action" data-action="request-restart">${t('game.restart')}</button>
    </div>`;
  const switcher = fromMenu ? '' : renderGameSwitcher(gameId, activeGames);
  return `<div class="game-options-layout">
    <div class="game-options-scroll">
      <div class="game-options-card">
        <h2 id="game-options-title">${t(fromMenu ? 'game.options' : 'game.paused')}</h2>
        <div class="game-options-actions">${matchActions}${switcher}${matchSummary}${controls}</div>
      </div>
    </div>
    <button type="button" class="game-options-exit" data-action="${fromMenu ? 'close-game-options' : menuAction}"${fromMenu && !matchSection ? ' autofocus' : ''}>${t('game.exitToMenu')}</button>
  </div>`;
}

export function renderGameOptionsTrigger({ compact = false } = {}) {
  const label = t('game.pause');
  const stroke = 'M8 5Q7.6 11.5 8.1 19';
  const icon = `<svg class="game-options-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${stroke}"/><path d="${stroke}" transform="rotate(180 12 12)"/></svg>`;
  return `<div class="tools"><button type="button" class="game-options-trigger${compact ? ' compact' : ''}" data-action="open-game-options" aria-haspopup="dialog" aria-controls="game-options"${compact ? ` aria-label="${label}"` : ''}>${icon}${compact ? '' : label}</button></div>`;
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
  const chip = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(player.color)
    ? `<span class="chip" style="background:${player.color}"></span>`
    : '';
  return `<button class="restart-player" data-action="confirm-restart" aria-describedby="restart-status" data-i="${index}" ${approved ? 'disabled' : ''}><span>${chip}${escapeHtml(displayPlayerName(player))}</span><small>${t(approved ? 'game.restartConfirmed' : 'game.confirmRestart')}</small></button>`;
}

export function renderRestartConfirmation(
  players,
  approvals = new Set(),
  warningKey = 'game.restartWarning',
) {
  const status = t(approvals.size ? 'game.waitingOther' : 'game.bothConfirm');
  const title = t('game.restartTitle');
  return `<div class="game-options-card restart-confirmation">
    <div class="restart-side top"><h2 aria-hidden="true">${title}</h2>${renderRestartPlayer(players[1], 1, approvals)}</div>
    <div class="restart-confirmation-copy">
      <p>${t(warningKey)} ${t('game.restartPreserved')}</p>
      <p id="restart-status" class="note" role="status">${status}</p>
      <button data-action="cancel-restart" autofocus>${t('game.keepPlaying')}</button>
    </div>
    <div class="restart-side bottom"><h2 id="game-options-title">${title}</h2>${renderRestartPlayer(players[0], 0, approvals)}</div>
  </div>`;
}

export function renderGame(
  game,
  settings,
  message = '',
  player = 0,
  openColorSelectors = new Set(),
  replayState = null,
) {
  const toast = renderCelebration(message, { orientation: player ? 'inverted' : 'normal' });
  const options = game.done || game.replaying ? '' : renderGameOptionsControl(settings);
  const replayControls = replayState ? renderReplayControls(replayState) : '';
  return `<div class="game${replayState ? ' replay-mode' : ''}">${renderPanel(game, 1, openColorSelectors)}<div class="boardwrap">${renderBoard(game)}${toast}${replayControls}</div>${renderPanel(game, 0, openColorSelectors)}${options}</div>`;
}

export function renderGameOver(game) {
  const faces = [1, 0].map((index) => {
    const score = game.scores[index];
    const opponentScore = game.scores[1 - index];
    const resultKey = score === opponentScore ? 'draw' : score > opponentScore ? 'win' : 'loss';
    return {
      index,
      resultKey,
      dataAttribute: ` data-result-side="${index}"`,
    };
  });
  const result = renderResultDialog(faces, {
    canReplay: Array.isArray(game.moves) && game.moves.length > 0,
    rematchAction: 'rematch',
    menuAction: 'menu',
  });
  return `<div class="game game-over">${renderPanel(game, 1, new Set(), true)}<div class="boardwrap">${renderBoard(game)}</div>${renderPanel(game, 0, new Set(), true)}${result}</div>`;
}
