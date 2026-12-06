import { colorNames, palette } from '../constants.js';
import { displayPlayerName, t } from '../i18n.js';
import { contrast, escapeHtml } from '../utils.js';

export function renderColorSelector({ game, index, id, toggleAction, colorDataAttribute }) {
  const player = game.players[index];
  const opponentColor = game.players[1 - index].color.toLowerCase();
  const swatches = palette
    .filter((color) => color.toLowerCase() !== opponentColor)
    .map((color) => {
      const colorIndex = palette.indexOf(color);
      const selected = player.color.toLowerCase() === color.toLowerCase();
      return `<button class="color-option" style="background:${color};color:${contrast(color)}" aria-label="${t(`color.${colorNames[colorIndex]}`)}" aria-pressed="${selected}" ${colorDataAttribute}="${color}" data-i="${index}">${selected ? '✓' : ''}</button>`;
    })
    .join('');

  return `<div id="${id}" class="floating-window color-selector" role="dialog" aria-label="${t('game.chooseColor')}"><div class="color-selector-header"><p>${t('game.chooseColor')}</p><button class="color-selector-close" data-action="${toggleAction}" data-i="${index}" aria-label="${t('game.closeColor')}">×</button></div><div class="color-options">${swatches}</div></div>`;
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
}) {
  const player = game.players[index];
  const playerName = escapeHtml(displayPlayerName(player));
  const active = !game.done && game.turn === index;
  const selectorOpen = !game.done && openColorSelectors.has(index);
  const colorControl = game.done
    ? `<span class="chip" style="background:${player.color}" aria-hidden="true"></span>`
    : `<button class="color-trigger" data-action="${toggleAction}" data-i="${index}" aria-label="${t('game.changeColor', { player: playerName })}" aria-expanded="${selectorOpen}" aria-controls="${selectorId}"><span class="chip" style="background:${player.color}" aria-hidden="true"></span></button>`;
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
  return `<div class="${classes}"${style}><div class="player-details"><div class="player-name">${colorControl}<span>${playerName}</span>${nameExtraHtml}</div>${statusHtml}</div>${trailingHtml}${selector}</div>`;
}

export function renderResultDialog(faces) {
  const firstTiltDirection = Math.random() < 0.5 ? -1 : 1;
  const content = faces
    .map(({ index, resultKey, scores, actions, dataAttribute = '' }) => {
      const tiltDirection = index ? firstTiltDirection : -firstTiltDirection;
      const tilt = (tiltDirection * (0.8 + Math.random() * 1.2)).toFixed(2);
      const scoreList = scores
        .map(({ label, value }) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
        .join('');
      const actionList = actions
        .map(
          ({ action, label }) =>
            `<button data-action="${action}" data-result-action data-i="${index}">${label}</button>`,
        )
        .join('');
      return `<section class="result-face ${index ? 'top' : 'bottom'}" style="--result-tilt:${tilt}deg"${dataAttribute} aria-labelledby="game-result-title-${index}"><h2 id="game-result-title-${index}" class="result">${t(`game.result.${resultKey}`)}</h2><dl class="result-scores">${scoreList}</dl><div class="game-result-actions">${actionList}</div></section>`;
    })
    .join('');

  return `<dialog id="game-result" class="game-result" aria-label="${t('game.over')}" tabindex="-1"><div class="game-result-layout">${content}</div></dialog>`;
}
