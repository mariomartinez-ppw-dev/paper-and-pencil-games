import { colorNames, palette } from '../constants.js';
import { contrast, escapeHtml } from '../utils.js';

export function renderPlayerSetup(draft, index) {
  const player = draft[index];
  const swatches = palette
    .map((color, colorIndex) => {
      if (index === 1 && color === draft[0].color) return '';
      return `<button class="swatch" style="background:${color};color:${contrast(color)}" aria-label="${colorNames[colorIndex]}" aria-pressed="${player.color === color}" data-color="${color}">${player.color === color ? '✓' : ''}</button>`;
    })
    .join('');

  return `<div class="setup"><span class="note">Pencil ${index + 1} of 2</span><h2>Player ${index + 1}</h2><label for="name">Your name</label><input id="name" maxlength="24" placeholder="Player ${index + 1}" value="${escapeHtml(player.name)}" autocomplete="off"><p>Choose your ink</p><div class="palette">${swatches}</div><button data-action="continue" data-i="${index}">Continue →</button><button data-action="${index ? 'backsetup' : 'menu'}">Back</button></div>`;
}

export function renderBoardSetup() {
  return '<div class="center"><h2>Choose a page</h2><button data-size="4">Quick Game · 9 boxes</button><button data-size="5">Classic Game · 16 boxes</button><button data-action="backsize">Back</button></div>';
}
