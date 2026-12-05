import { colorNames, palette } from '../constants.js';
import { displayPlayerName, t } from '../i18n.js';
import { contrast, escapeHtml } from '../utils.js';

export function renderPlayerSetup(draft, index, firstPlayerBackAction = 'menu') {
  const player = draft[index];
  const handoff = index ? `<p class="handoff-note">${t('setup.passPhone')}</p>` : '';
  const swatches = palette
    .map((color, colorIndex) => {
      if (index === 1 && color === draft[0].color) return '';
      return `<button class="swatch" style="background:${color};color:${contrast(color)}" aria-label="${t(`color.${colorNames[colorIndex]}`)}" aria-pressed="${player.color === color}" data-color="${color}">${player.color === color ? '✓' : ''}</button>`;
    })
    .join('');

  const defaultPlayer = { name: '', autoPlayer: index + 1 };
  return `<div class="setup"><div class="setup-content">${handoff}<span class="note">${t('setup.pencil', { number: index + 1 })}</span><h2>${t('common.player', { number: index + 1 })}</h2><label for="name">${t('setup.name')}</label><input id="name" maxlength="24" placeholder="${displayPlayerName(defaultPlayer)}" value="${escapeHtml(player.autoPlayer ? '' : player.name)}" autocomplete="off"><p>${t('setup.chooseInk')}</p><div class="palette">${swatches}</div></div><div class="setup-actions"><button data-action="continue" data-i="${index}">${t('setup.continue')}</button><button data-action="${index ? 'backsetup' : firstPlayerBackAction}">${t('common.back')}</button></div></div>`;
}

export function renderBoardSetup() {
  return `<div class="setup board-setup"><div class="setup-content"><span class="note">${t('common.player', { number: 2 })}</span><h2>${t('setup.choosePage')}</h2><div class="board-choices"><button data-size="4">${t('setup.quickGame')}</button><button data-size="5">${t('setup.classicGame')}</button></div></div><div class="setup-actions"><button data-action="backsize">${t('common.back')}</button></div></div>`;
}
