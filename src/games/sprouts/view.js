import { renderGameOptions } from '../../game/view.js';
import {
  renderPlayerPanel,
  renderReplayControls,
  renderResultDialog,
} from '../../game/shared-view.js';
import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { renderPaperDetails } from '../../screens/menu.js';
import { rankedSproutsPlayers, sproutsPlayerStats } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';
import { pathData } from './Game.js';

const spotShapes = [
  'M-30-5Q-29-23-15-29Q1-35 17-25Q32-18 28 1Q33 18 17 27Q2 34-13 28Q-31 23-28 6Q-34-2-30-5Z',
  'M-32-8Q-24-27-7-28Q11-31 27-18Q34-7 29 10Q25 27 7 29Q-12 31-25 19Q-35 8-32-8Z',
  'M-24-13Q-16-32 3-31Q22-30 27-12Q33 5 23 21Q12 35-7 30Q-27 27-29 8Q-31-5-24-13Z',
];

function renderPanel(game, index, openColorSelectors, showResultControl = false) {
  const active = !game.done && !game.replaying && game.turn === index;
  const statusHtml = showResultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${t(game.replaying ? 'replay.reviewing' : game.done ? 'game.finalBoard' : active ? 'game.yourTurn' : 'game.waiting')}</small>`;
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'toggle-sprouts-color',
    colorDataAttribute: 'data-sprouts-game-color',
    selectorId: `sprouts-color-selector-${index}`,
    statusHtml,
    className: 'sprouts-player',
    activeStyle: active ? `--sprouts-player-color:${game.players[index].color}` : '',
  });
}

export function renderSproutsBoard(game, selectedSpot = null) {
  const curves = game.curves
    .map(
      (curve) =>
        `<path class="sprouts-curve${curve.id === game.lastMove ? ' last' : ''}" d="${pathData(curve.points)}" stroke="${game.players[curve.player].color}"/>`,
    )
    .join('');
  const spots = game.spots
    .map((spot, index) => {
      const rotation = ((spot.x + spot.y + index * 13) % 24) - 12;
      const shape = spotShapes[index % spotShapes.length];
      const disabledMark =
        spot.degree === 3
          ? `<path class="sprouts-spot-disabled-mark" d="M-8-8L8 8M8-8L-8 8" transform="translate(${spot.x} ${spot.y}) rotate(${rotation / 2})"/>`
          : '';
      return `<path class="sprouts-spot" d="${shape}" transform="translate(${spot.x} ${spot.y}) rotate(${rotation}) scale(.43)"/>${disabledMark}`;
    })
    .join('');
  const controls = game.spots
    .map((spot) => {
      const available = spot.degree < 3 && !game.done && !game.replaying;
      const selected = selectedSpot === spot.id;
      const label = t('sprouts.spotLabel', {
        number: formatNumber(spot.id + 1),
        remaining: formatNumber(3 - spot.degree),
      });
      return `<button class="sprouts-spot-hit${selected ? ' selected' : ''}" style="--spot-x:${spot.x / 10}%;--spot-y:${spot.y / 7}%" data-sprouts-spot="${spot.id}" aria-label="${escapeHtml(label)}" aria-pressed="${selected}" ${available ? '' : 'disabled'}></button>`;
    })
    .join('');
  return `<div class="sprouts-canvas"><svg class="sprouts-board" viewBox="0 0 1000 700" role="img" aria-label="${t('sprouts.board', { count: formatNumber(game.spotCount) })}"><path class="sprouts-safe-area" d="M130 105Q500 82 870 105L890 585Q505 617 110 585Z"/>${curves}<path class="sprouts-preview" data-sprouts-preview/><g>${spots}</g></svg><div class="sprouts-hit-layer">${controls}</div></div>`;
}

function renderResult(game) {
  const faces = [1, 0].map((index) => ({
    index,
    resultKey: game.winner === index ? 'win' : 'loss',
    scores: [{ label: t('sprouts.curvesPlayed'), value: formatNumber(game.curves.length) }],
    actions: [
      { action: 'view-final-board', label: t('game.viewFinalBoard') },
      ...(Array.isArray(game.moves) && game.moves.length
        ? [{ action: 'replay-open', label: t('replay.action') }]
        : []),
      { action: 'sprouts-rematch', label: t('game.rematch') },
      { action: 'sprouts-menu', label: t('common.menu') },
    ],
  }));
  return renderResultDialog(faces);
}

export function renderSproutsGame(
  game,
  settings,
  openColorSelectors = new Set(),
  gameOver = false,
  selectedSpot = null,
  feedbackKey = null,
  replayState = null,
) {
  const options =
    game.done || game.replaying
      ? ''
      : `<div class="tools"><button class="game-options-trigger" data-action="open-sprouts-options" aria-haspopup="dialog" aria-controls="game-options">${t('game.options')}</button></div><dialog id="game-options" class="game-options" aria-labelledby="game-options-title">${renderGameOptions(settings, game.curves.length > 0, 'sprouts.menu')}</dialog>`;
  const help =
    game.done || game.replaying
      ? ''
      : `<p class="sprouts-instructions${feedbackKey ? ' error' : ''}" aria-live="polite">${t(feedbackKey ?? (selectedSpot === null ? 'sprouts.chooseStart' : 'sprouts.chooseEnd'))}</p>`;
  const replayControls = replayState ? renderReplayControls(replayState) : '';
  return `<div class="game sprouts-game${replayState ? ' replay-mode' : ''}">${renderPanel(game, 1, openColorSelectors, gameOver)}<div class="boardwrap sprouts-boardwrap">${renderSproutsBoard(game, selectedSpot)}${help}${replayControls}</div>${renderPanel(game, 0, openColorSelectors, gameOver)}${options}${gameOver ? renderResult(game) : ''}</div>`;
}

export function renderSproutsMenu(hasActiveGame, random = Math.random) {
  return `<div class="center menu-page">${renderPaperDetails(random)}<h1>Sprouts</h1><p class="game-alias">${t('catalog.sprouts.subtitle')}</p><p class="note">${t('sprouts.tagline')}</p><div class="menu">${hasActiveGame ? `<button data-action="sprouts-resume">${t('menu.resume')}</button>` : ''}<button data-action="sprouts-new">${t('menu.new')}</button><button data-action="sprouts-players">${t('menu.players')}</button><button data-action="sprouts-rules">${t('menu.rules')}</button><button data-action="catalog">${t('menu.catalog')}</button></div></div>`;
}

export function renderSproutsPlayers(store) {
  const ranked = rankedSproutsPlayers(store, getLocale());
  const content = ranked.length
    ? ranked
        .map(
          ({ player, stats }) =>
            `<button data-sprouts-player="${escapeHtml(player.id)}">${escapeHtml(displayPlayerName(player))}<br><small>${plural('players.wins', stats.wins)} · ${plural('players.games', stats.rows.length)}</small></button>`,
        )
        .join('')
    : `<p>${t('players.empty')}</p>`;
  return `<h2>${t('players.title')}</h2><div class="history">${content}</div><button data-action="sprouts-menu">${t('common.back')}</button>`;
}

export function renderSproutsPlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  if (!player) return null;
  const stats = sproutsPlayerStats(store, id);
  const rows = stats.rows
    .slice()
    .reverse()
    .map((entry) => {
      const opponent = entry.players.find((candidate) => candidate.id !== id);
      const result = entry.winnerId === id ? 'win' : 'loss';
      return `<article>${escapeHtml(displayPlayerName(opponent))} · ${t(`players.result.${result}`)}<br><small>${formatDate(entry.date)} · ${t('sprouts.spotCount', { count: formatNumber(entry.spotCount) })}</small></article>`;
    })
    .join('');
  const rate = stats.rows.length ? Math.round((stats.wins / stats.rows.length) * 100) : 0;
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', stats.wins)} · ${plural('players.losses', stats.losses)}<br>${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${rows}</div><button data-action="sprouts-players">${t('common.back')}</button>`;
}

function ruleDiagram(content, className) {
  return `<svg class="sprouts-rule-diagram ${className}" viewBox="0 0 160 110" aria-hidden="true">${content}</svg>`;
}

export function renderSproutsRules() {
  const dot = (x, y) => `<circle class="sprouts-rule-dot" cx="${x}" cy="${y}" r="6"/>`;
  const curve = (path, color = 'one') => `<path class="sprouts-rule-curve ${color}" d="${path}"/>`;
  const steps = [
    {
      key: 'start',
      diagram: ruleDiagram(
        `${dot(45, 65)}${dot(115, 45)}<text x="45" y="92">3</text><text x="115" y="25">3</text>`,
        'start',
      ),
    },
    {
      key: 'connect',
      diagram: ruleDiagram(
        `${dot(34, 70)}${dot(126, 44)}${curve('M34 70C58 16 101 92 126 44')}`,
        'connect',
      ),
    },
    {
      key: 'newSpot',
      diagram: ruleDiagram(
        `${dot(30, 72)}${dot(130, 42)}${curve('M30 72C57 12 101 94 130 42')}${dot(79, 55)}<text x="79" y="84">1</text>`,
        'new-spot',
      ),
    },
    {
      key: 'win',
      diagram: ruleDiagram(
        `${dot(28, 68)}${dot(132, 42)}${curve('M28 68C53 13 102 95 132 42')}${dot(80, 55)}${curve('M80 55C55 31 42 97 84 94C120 91 112 59 80 55', 'two')}`,
        'win',
      ),
    },
  ];
  const content = steps
    .map(
      ({ key, diagram }, index) =>
        `<article class="rules-step"><div class="rules-illustration">${diagram}</div><div class="rules-copy"><h3><span>${index + 1}.</span> ${t(`sprouts.rules.${key}.title`)}</h3><p>${t(`sprouts.rules.${key}.body`)}</p></div></article>`,
    )
    .join('');
  return `<div class="static-page rules-page sprouts-rules-page"><header><h2>${t('sprouts.rules.title')}</h2><p class="rules-tagline">${t('sprouts.rules.tagline')}</p></header><div class="rules-steps sprouts-rules-steps">${content}</div><button data-action="sprouts-menu">${t('common.back')}</button></div>`;
}
