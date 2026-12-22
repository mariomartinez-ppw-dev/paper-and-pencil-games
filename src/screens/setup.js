import { colorNames, palette } from '../constants.js';
import { displayPlayerName, formatNumber, t } from '../i18n.js';
import { contrast, escapeHtml } from '../utils.js';

export function renderPlayerSetup(
  draft,
  index,
  firstPlayerBackAction = 'menu',
  { name = true, color = true } = {},
) {
  const player = draft[index];
  const handoff = index ? `<p class="handoff-note">${t('setup.passPhone')}</p>` : '';
  const defaultPlayer = { name: '', autoPlayer: index + 1 };
  const nameField = name
    ? `<label for="name">${t('setup.name')}</label><input id="name" maxlength="24" placeholder="${displayPlayerName(defaultPlayer)}" value="${escapeHtml(player.autoPlayer ? '' : player.name)}" autocomplete="off">`
    : '';
  const ink = color ? renderInkPicker(draft, index) : '';
  return `<div class="setup"><div class="setup-content">${handoff}<span class="note">${t('setup.pencil', { number: index + 1 })}</span><h2>${t('common.player', { number: index + 1 })}</h2>${nameField}${ink}</div><div class="setup-actions"><button data-action="continue" data-i="${index}">${t('setup.continue')}</button><button data-action="${index ? 'backsetup' : firstPlayerBackAction}">${t('common.back')}</button></div></div>`;
}

function renderInkPicker(draft, index) {
  const player = draft[index];
  const swatches = palette
    .map((color, colorIndex) => {
      if (index === 1 && color === draft[0].color) return '';
      return `<button class="swatch" style="background:${color};color:${contrast(color)}" aria-label="${t(`color.${colorNames[colorIndex]}`)}" aria-pressed="${player.color === color}" data-color="${color}">${player.color === color ? '✓' : ''}</button>`;
    })
    .join('');

  return `<p>${t('setup.chooseInk')}</p><div class="palette">${swatches}</div>`;
}

export function renderBoardSetup({ game = 'dots-and-boxes', showPlayerLabel = true } = {}) {
  const hex = game === 'hex';
  const title = t(hex ? 'hex.setup.chooseBoard' : 'setup.choosePage');
  const playerLabel = showPlayerLabel
    ? `<span class="note">${t('common.player', { number: 2 })}</span>`
    : '';
  const sizes = hex ? [7, 9] : [4, 5];
  const choices = sizes
    .map((size, index) => {
      const measure = hex
        ? `${formatNumber(size)}×${formatNumber(size)}`
        : t('setup.pagePoints', { count: formatNumber((size - 1) ** 2) });
      const label = t(index === 0 ? 'setup.quickGame' : 'setup.classicGame', { measure });
      return `<button data-${hex ? 'hex-' : ''}size="${size}">${label}</button>`;
    })
    .join('');
  return `<div class="setup board-setup"><div class="setup-content">${playerLabel}<h2>${title}</h2><div class="board-choices">${choices}</div></div><div class="setup-actions"><button data-action="${hex ? 'hex-backsize' : 'backsize'}">${t('common.back')}</button></div></div>`;
}

export function renderSproutsSpotSetup({ showPlayerLabel = true } = {}) {
  const playerLabel = showPlayerLabel
    ? `<span class="note">${t('common.player', { number: 2 })}</span>`
    : '';
  const choices = [2, 3]
    .map((count, index) => {
      const measure = t('sprouts.setup.spotCount', { count: formatNumber(count) });
      const label = t(index === 0 ? 'setup.quickGame' : 'setup.classicGame', { measure });
      return `<button data-sprouts-spots="${count}">${label}</button>`;
    })
    .join('');
  return `<div class="setup board-setup sprouts-spot-setup"><div class="setup-content">${playerLabel}<h2>${t('sprouts.setup.chooseSpots')}</h2><p class="note">${t('sprouts.setup.safePlacement')}</p><div class="board-choices">${choices}</div></div><div class="setup-actions"><button data-action="sprouts-backspots">${t('common.back')}</button></div></div>`;
}
