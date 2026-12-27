import { renderOptionStateLabel } from '../../game/view.js';
import { getLocale, t } from '../../i18n.js';
import { renderMatchHistory, renderRankedPlayers } from '../../screens/players.js';
import {
  defaultBattleshipPlayers,
  matchPlayerStats,
  rankMatchPlayers,
} from '../../state/app-store.js';
import { renderGameMenu } from '../../screens/menu.js';
import { gameIds } from '../registry.js';
import { battleshipSizes, fleetSpec } from './fleet.js';
import { aimGuideCells, renderBoard, renderShip, shotMark } from './board-view.js';
import { defaultOptions } from './Game.js';
import { shipProfile } from './ship-profiles.js';

const fleetSizes = battleshipSizes.map((size) => ({
  size,
  ships: fleetSpec(size).sort((a, b) => b.length - a.length),
}));
const maxFleetLength = Math.max(
  ...fleetSizes.map(({ ships }) => ships.reduce((total, { length }) => total + length, 0)),
);
const maxFleetGaps = Math.max(...fleetSizes.map(({ ships }) => ships.length - 1));

export function renderBattleshipFleetPreview(size) {
  const { ships } = fleetSizes.find((fleet) => fleet.size === size);
  const profiles = ships
    .map(
      ({ id, length }) =>
        `<span style="--ship-length:${length}">${shipProfile(id, 'horizontal', { divisionCount: length - 1 })}</span>`,
    )
    .join('');
  return `<div class="battleship-preview-ships" aria-hidden="true">${profiles}</div>
    <p class="battleship-option-note">${t('battleship.shipsEach', { count: ships.length })}</p>`;
}

function renderBoardSizeOptions(selectedSize) {
  const locale = getLocale();
  const formatFleet = new Intl.ListFormat(locale === 'en' ? 'en-GB' : locale);
  const choices = fleetSizes
    .map(({ size, ships }) => {
      const fleet = formatFleet.format(ships.map(({ length }) => String(length)));
      const label = t('battleship.boardSizeDescription', { size, count: ships.length, fleet });
      return `<label>
        <input type="radio" name="battleship-board-size" value="${size}" aria-label="${label}"${selectedSize === size ? ' checked autofocus' : ''}>
        <span>${size} × ${size}</span>
      </label>`;
    })
    .join('');
  return `<div class="battleship-size-option" style="--fleet-max-length:${maxFleetLength};--fleet-max-gaps:${maxFleetGaps}">
    <p class="battleship-size-label" id="battleship-size-label">${t('battleship.boardSize')}</p>
    <div class="battleship-size-choices" role="radiogroup" aria-labelledby="battleship-size-label">${choices}</div>
    <div class="battleship-fleet-preview" data-battleship-fleet-preview>${renderBattleshipFleetPreview(selectedSize)}</div>
  </div>`;
}

export function battleshipDialogOptions(options, { fromMenu = false, faceTop } = {}) {
  const { size, salvo, peek } = options;
  if (!fromMenu) {
    const rules = [`${size} × ${size}`];
    if (salvo) rules.push(t('battleship.salvoOption'));
    if (peek) rules.push(t('battleship.peek'));
    return {
      gameId: gameIds.battleship,
      faceTop,
      matchSummary: `<p class="note battleship-current-rules">${t('battleship.currentGame', { rules: rules.join(' · ') })}</p>`,
    };
  }

  const control = (option, label, note, attributes) => {
    const noteId = `battleship-${option}-help`;
    return `<div class="battleship-option-with-note">
      <button type="button" data-action="battleship-option" data-battleship-option="${option}" ${attributes} aria-describedby="${noteId}">${label}</button>
      <p class="battleship-option-note" id="${noteId}">${note}</p>
    </div>`;
  };
  const salvoControl = control(
    'salvo',
    renderOptionStateLabel('battleship.salvoOption', salvo),
    t('battleship.salvoHelp'),
    `aria-pressed="${salvo}"`,
  );
  const peekControl = control(
    'peek',
    renderOptionStateLabel('battleship.peek', peek),
    t('battleship.peekHelp'),
    `aria-pressed="${peek}"`,
  );
  return {
    gameId: gameIds.battleship,
    fromMenu,
    matchSection: {
      id: 'game-options-next',
      title: 'battleship.nextGame',
      controls: renderBoardSizeOptions(size) + salvoControl + peekControl,
    },
  };
}

export function renderBattleshipMenu(inProgress, settings, options) {
  return renderGameMenu(
    gameIds.battleship,
    inProgress,
    settings,
    undefined,
    battleshipDialogOptions(options, { fromMenu: true }),
  );
}

function historyWithPlayers(history) {
  return history.map((entry) => {
    const players = entry.players
      ? entry.players.map((player, index) =>
          player.autoPlayer ? defaultBattleshipPlayers[index] : player,
        )
      : defaultBattleshipPlayers;
    return { ...entry, players, winnerId: players[entry.winner].id };
  });
}

function historyProfiles(history) {
  return [
    ...new Map(
      history.flatMap(({ players }) => players.map((player) => [player.id, player])),
    ).values(),
  ];
}

export function renderBattleshipPlayers(history) {
  const matches = historyWithPlayers(history);
  const ranked = rankMatchPlayers(historyProfiles(matches), matches, getLocale());
  return renderRankedPlayers(gameIds.battleship, ranked);
}

export function renderBattleshipPlayerDetails(history, id) {
  const matches = historyWithPlayers(history);
  const player =
    historyProfiles(matches).find((candidate) => candidate.id === id) ??
    defaultBattleshipPlayers.find((candidate) => candidate.id === id);
  if (!player) return null;
  const stats = matchPlayerStats(matches, id);
  return renderMatchHistory(gameIds.battleship, player, stats, ({ salvo }) =>
    salvo ? ` · ${t('battleship.salvoOption')}` : '',
  );
}

const rulesColumns = 4;
const rulesFleet = [
  { id: 'cruiser', cells: [0, 1, 2] },
  { id: 'destroyer', cells: [10, 11] },
];

function ruleHand(area) {
  return `<svg class="battleship-rule-hand" style="${area}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 175 178" width="175" height="178" aria-hidden="true" focusable="false">
    <g transform="translate(14 -4) rotate(-24)" stroke="currentColor" stroke-width="8.5" stroke-linejoin="round" stroke-linecap="round" fill="none">
      <path d="M16 180Q-6 166 -19 147L-37 121Q-45 108 -35 101Q-26 96 -17 107L-13 112L-13 27Q-13 13 0 13Q13 13 13 27L13 66Q14 53 26 53Q39 53 39 67L39 71Q41 59 52 59Q65 60 65 74L65 80Q67 68 77 69Q90 71 90 86L89 132Q88 158 76 178" style="fill:var(--papel,transparent)"/>
      <path d="M13 66L13 92M39 70L39 94M65 78L65 96"/>
    </g>
  </svg>`;
}

function ruleDiagram({ fleet = [], sunk = false, shots = {}, aim } = {}) {
  const guides = aim === undefined ? [] : aimGuideCells(rulesColumns, aim);
  const ships = fleet
    .map((ship) => renderShip(rulesColumns, ship, { sunkAt: sunk ? ship.cells.at(-1) : undefined }))
    .join('');
  return renderBoard(
    rulesColumns,
    null,
    (cell, _coord, area) => {
      const onSunkShip = sunk && fleet.some((ship) => ship.cells.includes(cell));
      const orientation = onSunkShip ? ' data-ship-orientation="horizontal"' : '';
      const mark = cell === aim ? 'target' : guides.includes(cell) ? 'guide' : '';
      const guide = mark ? ` data-aim-mark="${mark}"` : '';
      const hand = cell === aim ? ruleHand(area) : '';
      return `<span class="battleship-cell" style="${area}"${orientation}${guide}>${shotMark(onSunkShip ? 'hit' : shots[cell])}</span>${hand}`;
    },
    ships,
    { rows: 3 },
  );
}

export function renderBattleshipRules({ peek, salvo } = defaultOptions) {
  const diagrams = [
    ['hide', ruleDiagram({ fleet: rulesFleet }), peek ? 'battleship.rules.hide.peek' : ''],
    [
      'fire',
      ruleDiagram({ aim: 5 }),
      salvo ? 'battleship.rules.fire.salvo' : 'battleship.rules.fire.single',
    ],
    [
      'hit',
      ruleDiagram({
        fleet: [{ id: 'cruiser', cells: [9, 10, 11] }],
        sunk: true,
        shots: { 0: 'miss', 2: 'hit' },
      }),
    ],
    ['win', ruleDiagram({ fleet: rulesFleet, sunk: true })],
  ];
  const steps = diagrams
    .map(
      ([key, diagram, extra], index) =>
        `<article class="rules-step">
      <div class="rules-illustration" aria-hidden="true" data-shot-ink="1">${diagram}</div>
      <div class="rules-copy"><h3><span>${index + 1}.</span> ${t(`battleship.rules.${key}.title`)}</h3><p>${t(`battleship.rules.${key}.body`)}${extra ? ` ${t(extra)}` : ''}</p></div>
    </article>`,
    )
    .join('');
  return `<section class="static-page rules-page battleship-rules">
    <header><h2 id="battleship-rules-title">${t('menu.rules')}</h2><p class="rules-tagline">${t('battleship.rules.tagline')}</p></header>
    <div class="rules-steps" role="region" aria-labelledby="battleship-rules-title" tabindex="0">${steps}</div>
    <button type="button" data-action="battleship-menu">${t('common.back')}</button>
  </section>`;
}
