import { renderGameOptionsDialog } from '../../game/view.js';
import { t } from '../../i18n.js';
import { renderPaperDetails } from '../../screens/menu.js';
import { gameById, gameIds } from '../registry.js';
import { battleshipSizes, fleetSpec } from './fleet.js';
import { shipLines } from './board-view.js';
import { defaultOptions } from './Game.js';

export function renderMatchOptions({ size, salvo, peek }) {
  const sizes = battleshipSizes
    .map((boardSize) => {
      const lengths = fleetSpec(boardSize)
        .map(({ length }) => length)
        .join(', ');
      return `<option value="${boardSize}"${boardSize === size ? ' selected' : ''}>${boardSize} × ${boardSize} · ${lengths}</option>`;
    })
    .join('');
  return `<fieldset class="battleship-match-options">
    <legend>${t('battleship.nextGame')}</legend>
    <label class="setting-row">
      <span>${t('battleship.boardSize')}</span>
      <span class="setting-select"><select data-battleship-option="size">${sizes}</select></span>
    </label>
    <label class="setting-row">
      <span>${t('battleship.salvoOption')}</span>
      <input type="checkbox" data-battleship-option="salvo" aria-describedby="battleship-salvo-help"${salvo ? ' checked' : ''}>
    </label>
    <p id="battleship-salvo-help">${t('battleship.salvoHelp')}</p>
    <label class="setting-row">
      <span>${t('battleship.peek')}</span>
      <input type="checkbox" data-battleship-option="peek" aria-describedby="battleship-peek-help"${peek ? ' checked' : ''}>
    </label>
    <p id="battleship-peek-help">${t('battleship.peekHelp')}</p>
  </fieldset>`;
}

export function renderBattleshipMenu(hasGame, inProgress, settings, options) {
  const button = (action, key) =>
    `<button type="button" data-action="battleship-placement" data-battleship="${action}">${t(key)}</button>`;
  const dialog = renderGameOptionsDialog(settings, {
    gameId: 'battleship',
    fromMenu: true,
    matchControls: renderMatchOptions(options),
  });
  return `<div class="center menu-page">${renderPaperDetails()}<h1>${gameById(gameIds.battleship).title}</h1>
    <p class="note">${t('catalog.battleship.description')}</p>
    <div class="menu">
      ${hasGame ? button('resume', inProgress ? 'menu.resume' : 'battleship.viewResult') : ''}
      ${button('new', 'menu.new')}
      <button type="button" data-action="open-game-options" aria-haspopup="dialog" aria-controls="game-options">${t('game.options')}</button>
      ${button('rules', 'menu.rules')}
      <button type="button" data-action="catalog">${t('menu.catalog')}</button>
    </div>
  </div>${dialog}`;
}

const sea =
  '<path class="battleship-rule-grid" d="M10 10Q48 9 101 10l-1 72q-43 1-90 0Z M10 34Q59 33 101 34M10 58Q59 57 100 58M33 10l-1 72M55 10v72M78 10l-1 72"/>';
const hit = '<path class="rules-stroke accent" d="M39 40l11 12m0-12L39 52"/>';
const hull = (id, transform, sunk = false) =>
  `<g class="battleship-rule-ship${sunk ? ' sunk' : ''}" transform="${transform}">${shipLines(id, sunk)}</g>`;

function sunkFleet(size) {
  const fleet = fleetSpec(size);
  const cellWidth = 10;
  const gap = 3;
  let x = 1;
  const ships = fleet
    .map(({ id, length }) => {
      const width = cellWidth * length;
      const ship = hull(id, `translate(${x} 14) scale(${width / 100} .85)`, true);
      x += width + gap;
      return ship;
    })
    .join('');
  return { ships, viewBox: `0 0 ${x - gap + 1} 56` };
}

export function renderBattleshipRules({ size, peek } = defaultOptions) {
  const fleet = sunkFleet(size);
  const diagrams = [
    [
      'hide',
      `${sea}${hull('cruiser', 'translate(11 11) scale(.65 .62)')}${hull('destroyer', 'translate(57 60) scale(.41 .57)')}`,
    ],
    [
      'fire',
      `${sea}<path class="rules-stroke accent" d="M45 35q9 0 10 11-1 10-10 11-10-1-11-11 0-10 11-11Z M44 40v12m-5-6h12"/><path class="rules-stroke" d="M59 71l-6-14q-1-4 3-5l9 8q1-5 5-3l14 9 5 12"/>`,
    ],
    [
      'hit',
      `${sea}${hit}<circle class="battleship-rule-miss" cx="22" cy="22" r="2.6"/><g class="battleship-rule-ship" transform="translate(35 60) scale(.62 .57)">${shipLines('cruiser', true)}</g>`,
    ],
    ['win', fleet.ships, fleet.viewBox],
  ];
  const steps = diagrams
    .map(
      ([key, diagram, viewBox = '0 0 112 92'], index) =>
        `<article class="rules-step">
      <div class="rules-illustration"><svg class="battleship-rule-${key}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${diagram}</svg></div>
      <div class="rules-copy"><h3><span>${index + 1}.</span> ${t(`battleship.rules.${key}.title`)}</h3><p>${t(`battleship.rules.${key}.body`)}${key === 'hide' && peek ? ` ${t('battleship.rules.hide.peek')}` : ''}</p></div>
    </article>`,
    )
    .join('');
  return `<section class="static-page rules-page battleship-rules">
    <header><h2>${t('menu.rules')}</h2><p class="rules-tagline">${t('battleship.rules.tagline')}</p></header>
    <div class="rules-steps">${steps}</div>
    <button type="button" data-action="battleship-menu">${t('common.back')}</button>
  </section>`;
}
