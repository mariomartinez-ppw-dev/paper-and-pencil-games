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
import { fleetSpec } from './fleet.js';
import { shipLines } from './board-view.js';
import { defaultOptions } from './Game.js';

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

  const lengths = fleetSpec(size).map(({ length }) => String(length));
  const locale = getLocale() === 'en' ? 'en-GB' : getLocale();
  const fleet = new Intl.ListFormat(locale).format(lengths);
  const control = (option, label, note, attributes) => {
    const noteId = `battleship-${option}-help`;
    return `<div class="battleship-option-with-note">
      <button type="button" data-action="battleship-option" data-battleship-option="${option}" ${attributes} aria-describedby="${noteId}">${label}</button>
      <p class="battleship-option-note" id="${noteId}">${note}</p>
    </div>`;
  };
  const board = control(
    'size',
    t('battleship.boardSize', { size }),
    t('battleship.fleetSize', { count: lengths.length, fleet }),
    'autofocus',
  );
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
      controls: board + salvoControl + peekControl,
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

const sea =
  '<path class="battleship-rule-grid" d="M10 10Q48 9 101 10l-1 72q-43 1-90 0Z M10 34Q59 33 101 34M10 58Q59 57 100 58M33 10l-1 72M55 10v72M78 10l-1 72"/>';
const hit = '<path class="rules-stroke accent" d="M39 16l11 12m0-12L39 28"/>';

function ruleShip(context, id, row, column, length, sunk = false) {
  const cellWidth = 22.5;
  const cellHeight = 24;
  const x = 10 + column * cellWidth;
  const y = 10 + row * cellHeight;
  const width = length * cellWidth;
  return `<g class="battleship-rule-ship${sunk ? ' sunk' : ''}" transform="translate(${x} ${y}) scale(${width / 100} .7)">${shipLines(id, length, { context, sunk })}</g>`;
}

function ruleFleet(context, sunk) {
  return (
    ruleShip(context, 'cruiser', 0, 0, 3, sunk) + ruleShip(context, 'destroyer', 2, 2, 2, sunk)
  );
}

export function renderBattleshipRules({ peek } = defaultOptions) {
  const diagrams = [
    ['hide', `${sea}${ruleFleet('hide', false)}`],
    [
      'fire',
      `${sea}<path class="rules-stroke accent" d="M45 35q9 0 10 11-1 10-10 11-10-1-11-11 0-10 11-11Z M44 40v12m-5-6h12"/><path class="rules-stroke" d="M59 71l-6-14q-1-4 3-5l9 8q1-5 5-3l14 9 5 12"/>`,
    ],
    [
      'hit',
      `${sea}${ruleShip('hit', 'cruiser', 0, 1, 3)}${hit}<circle class="battleship-rule-miss" cx="22" cy="22" r="2.6"/>${ruleShip('hit-sunk', 'cruiser', 2, 1, 3, true)}`,
    ],
    ['win', `${sea}${ruleFleet('win', true)}`],
  ];
  const steps = diagrams
    .map(
      ([key, diagram], index) =>
        `<article class="rules-step">
      <div class="rules-illustration"><svg class="battleship-rule-${key}" viewBox="0 0 112 92" aria-hidden="true" focusable="false">${diagram}</svg></div>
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
