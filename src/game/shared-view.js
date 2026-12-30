import { colorNames, palette } from '../constants.js';
import { displayPlayerName, formatNumber, t } from '../i18n.js';
import { contrast, escapeHtml } from '../utils.js';

export const playerBorderPath =
  'M15.5 2h16.7c5 .2 12.7 1 19.1.7 4.3.5 8.6-.3 13 .3 6.1 0 12.3-1 18.4-.7 5.9.4 10.1.5 17.6.4 7.4-.5 10.7 0 10.2 7.3q-.3 9-.1 16c0 8.7 1.3 25-.6 27.6-3 3.8-10 1-14.3 1.2-4-.2-9.6 1-13.5 0-5-.7-8.3.7-13.2.3-5 0-9.7-.8-14.5.3a64 64 0 0 1-19.2-.5c-5.9-.9-10 0-15.9-.1-4.7 0-15 1.8-16.6 0S2.2 43 2.2 39.1c-.4-9.2-.5-15.6.1-24.8.1-1.6-1.1-8.4 0-10.2C4.7.5 11.6 2.5 15.5 2';

export function renderCelebration(message, { orientation = 'normal' } = {}) {
  if (!message) return '';

  const side = orientation === 'inverted' ? 'top' : 'bottom';
  return `<div class="toast" role="status" aria-live="polite"><div class="toast-message ${side}">${escapeHtml(message)}</div></div>`;
}

export function renderColorSelector({ game, index, id, toggleAction, colorDataAttribute }) {
  const player = game.players[index];
  const playerName = escapeHtml(displayPlayerName(player));
  const opponentColor = game.players[1 - index].color.toLowerCase();
  const swatches = palette
    .filter((color) => color.toLowerCase() !== opponentColor)
    .map((color) => {
      const colorIndex = palette.indexOf(color);
      const selected = player.color.toLowerCase() === color.toLowerCase();
      return `<button class="color-option" style="background:${color};color:${contrast(color)}" aria-label="${t(`color.${colorNames[colorIndex]}`)}" aria-pressed="${selected}" ${colorDataAttribute}="${color}" data-i="${index}">${selected ? '✓' : ''}</button>`;
    })
    .join('');

  return `<div id="${id}" class="floating-window color-selector" role="dialog" aria-labelledby="${id}-title"><div class="color-selector-header"><h3 id="${id}-title">${t('game.choosePlayerColor', { player: playerName })}</h3><button class="color-selector-close" data-action="${toggleAction}" data-i="${index}" aria-label="${t('game.closeColor')}">×</button></div><div class="color-options">${swatches}</div></div>`;
}

export function renderPauseButton({ compact = false } = {}) {
  const label = t('game.pause');
  const stroke = 'M8 5Q7.6 11.5 8.1 19';
  const icon = `<svg class="game-options-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${stroke}"/><path d="${stroke}" transform="rotate(180 12 12)"/></svg>`;
  return `<button type="button" class="game-options-trigger${compact ? ' compact' : ''}" data-action="open-game-options" aria-haspopup="dialog" aria-controls="game-options"${compact ? ` aria-label="${escapeHtml(label)}"` : ''}>${icon}${compact ? '' : label}</button>`;
}

export function turnCueAttributes(game, id) {
  if (game.done || game.replaying) return '';
  return ` data-turn-cue="${id}/${game.turn}" data-turn-moves="${game.moves?.length ?? 0}" style="--turn-cue-ink:${game.players[game.turn].color}"`;
}

export function renderPlayerPanel({
  game,
  index,
  openColorSelectors,
  toggleAction,
  colorDataAttribute,
  selectorId,
  statusHtml,
  trailingHtml = '',
  nameExtraHtml = '',
  className = '',
  activeStyle = '',
  turnFrame = false,
}) {
  const player = game.players[index];
  const playerName = escapeHtml(displayPlayerName(player));
  const active = !game.done && !game.replaying && game.turn === index;
  const selectorOpen = !game.done && !game.replaying && openColorSelectors.has(index);
  const hasTurnFrame = turnFrame && !game.done && !game.replaying;
  const chip = `<span class="chip" style="background:${player.color}" aria-hidden="true"></span>`;
  const colorControl =
    game.done || game.replaying
      ? chip
      : `<button type="button" class="color-trigger" data-action="${toggleAction}" data-i="${index}" aria-label="${t('game.changeColor', { player: playerName })}" aria-expanded="${selectorOpen}" aria-controls="${selectorId}">${chip}</button>`;
  const selector = selectorOpen
    ? renderColorSelector({ game, index, id: selectorId, toggleAction, colorDataAttribute })
    : '';
  const style = active && activeStyle ? ` style="${activeStyle}"` : '';
  const classes = [
    'player',
    className,
    index ? 'top' : 'bottom',
    active ? 'active' : '',
    selectorOpen ? 'color-open' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const details = `<div class="player-details"><div class="player-name">${colorControl}<span>${playerName}</span>${nameExtraHtml}</div>${statusHtml}</div>${trailingHtml}`;
  const turnStyle = active ? ` style="--player-turn-color:${escapeHtml(player.color)}"` : '';
  const turnOutline =
    active && hasTurnFrame
      ? `<svg class="player-turn-outline" viewBox="0 0 112.6 57.5" preserveAspectRatio="none" aria-hidden="true"><path d="${playerBorderPath}" vector-effect="non-scaling-stroke"/></svg>`
      : '';
  const content = hasTurnFrame
    ? `<div class="player-turn"${turnStyle}>${turnOutline}${details}</div>`
    : details;
  return `<div class="${classes}"${style}>${content}${selector}</div>`;
}

const replayIcons = {
  start: '<path d="M5 5v14M19 5 8 12l11 7Z"/>',
  previous: '<path d="m15 6-6 6 6 6"/>',
  pause:
    '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  play: '<path d="m6 5 12 7-12 7Z"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
};

function renderReplayIcon(name) {
  return `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${replayIcons[name]}</svg>`;
}

export function renderReplayControls(
  { moveIndex, totalMoves, playing, speed, viewerSide },
  { placement = 'player' } = {},
) {
  const atStart = moveIndex === 0;
  const atEnd = moveIndex === totalMoves;
  const status = atStart
    ? t('replay.positionStart', { total: formatNumber(totalMoves) })
    : atEnd
      ? t('replay.positionFinal', { total: formatNumber(totalMoves) })
      : t('replay.positionMove', {
          current: formatNumber(moveIndex),
          total: formatNumber(totalMoves),
        });
  const progress = totalMoves ? (moveIndex / totalMoves) * 100 : 0;
  const toggleLabel = t(playing ? 'replay.pause' : 'replay.play');
  const centered = placement === 'center' ? ' replay-controls-centered' : '';
  return `<section class="replay-controls floating-window ${viewerSide ? 'top' : 'bottom'}${centered}" aria-label="${t('replay.controls')}">
    <div class="replay-header"><strong aria-live="polite">${status}</strong><button class="replay-results" data-action="replay-results">← ${t('replay.results')}</button></div>
    <div class="replay-progress" role="progressbar" aria-label="${status}" aria-valuemin="0" aria-valuemax="${totalMoves}" aria-valuenow="${moveIndex}"><span style="width:${progress}%"></span></div>
    <div class="replay-actions">
      <button data-action="replay-start" aria-label="${t('replay.start')}" title="${t('replay.start')}" ${atStart ? 'disabled' : ''}>${renderReplayIcon('start')}</button>
      <button data-action="replay-previous" aria-label="${t('replay.previous')}" title="${t('replay.previous')}" ${atStart ? 'disabled' : ''}>${renderReplayIcon('previous')}</button>
      <button data-action="replay-toggle" aria-label="${toggleLabel}" title="${toggleLabel}" aria-pressed="${playing}" ${atEnd ? 'disabled' : ''}>${renderReplayIcon(playing ? 'pause' : 'play')}</button>
      <button data-action="replay-next" aria-label="${t('replay.next')}" title="${t('replay.next')}" ${atEnd ? 'disabled' : ''}>${renderReplayIcon('next')}</button>
      <button data-action="replay-speed" aria-label="${t('replay.speed', { speed })}" title="${t('replay.speed', { speed })}">${speed}×</button>
    </div>
  </section>`;
}

export function renderResultDialog(
  faces,
  { canReplay = false, rematchAction, extraExitAction, menuAction },
) {
  const content = faces
    .map(({ index, resultKey, title, scores = [], message = '', dataAttribute = '' }) => {
      const heading = escapeHtml(title ?? t(`game.result.${resultKey}`));
      const scoreList = scores
        .map(({ label, value }) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
        .join('');
      const messageHtml = message ? `<p class="result-message">${escapeHtml(message)}</p>` : '';
      const scoresHtml = scoreList ? `<dl class="result-scores">${scoreList}</dl>` : '';
      const button = (action, label) =>
        `<button data-action="${action}" data-result-action data-i="${index}">${t(label)}</button>`;
      const replay = canReplay ? button('replay-open', 'replay.action') : '';
      const extra = extraExitAction ? button(extraExitAction.action, extraExitAction.labelKey) : '';
      return `<section class="result-face ${index ? 'top' : 'bottom'}"${dataAttribute} aria-labelledby="game-result-title-${index}"><h2 id="game-result-title-${index}" class="result">${heading}</h2>${scoresHtml}${messageHtml}<div class="game-result-actions"><div class="result-review-actions">${button('view-final-board', 'game.viewFinalBoard')}${replay}</div><div class="result-exit-actions">${button(rematchAction, 'game.rematch')}${extra}${button(menuAction, 'common.menu')}</div></div></section>`;
    })
    .join('');

  return `<dialog id="game-result" class="game-result" aria-label="${t('game.over')}" tabindex="-1"><div class="game-result-layout">${content}</div></dialog>`;
}
