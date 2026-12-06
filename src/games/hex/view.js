import { renderGameOptions } from '../../game/view.js';
import { renderPlayerPanel, renderResultDialog } from '../../game/shared-view.js';
import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { renderPaperDetails } from '../../screens/menu.js';
import { hexPlayerStats, rankedHexPlayers } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';

function renderPanel(game, index, openColorSelectors, showResultControl = false) {
  const player = game.players[index];
  const active = !game.done && game.turn === index;
  const status = showResultControl
    ? `<button class="result-summary" data-action="show-result" data-i="${index}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : `<small>${t(game.done ? 'game.finalBoard' : active ? 'game.yourTurn' : 'game.waiting')}</small>`;
  const side = t(`hex.side.${game.sides[index]}`);
  return renderPlayerPanel({
    game,
    index,
    openColorSelectors,
    toggleAction: 'toggle-hex-color',
    colorDataAttribute: 'data-hex-game-color',
    selectorId: `hex-color-selector-${index}`,
    statusHtml: status,
    trailingHtml: `<span class="hex-side-label">${t('hex.connectSides', { sides: side })}</span>`,
    className: 'hex-player',
    activeStyle: active ? `--hex-player-color:${player.color}` : '',
  });
}

function points(cx, cy, radius) {
  return [0, 60, 120, 180, 240, 300]
    .map((angle) => {
      const radians = (Math.PI / 180) * angle;
      return `${(cx + Math.cos(radians) * radius).toFixed(1)},${(cy + Math.sin(radians) * radius).toFixed(1)}`;
    })
    .join(' ');
}

export function renderHexBoard(game) {
  const radius = 26;
  const xStep = 45;
  const yStep = 39;
  const margin = 38;
  const width = margin * 2 + (game.size - 1) * xStep + (game.size - 1) * (xStep / 2) + radius * 2;
  const height = margin * 2 + (game.size - 1) * yStep + radius * 2;
  const horizontalPlayer = game.sides.indexOf('horizontal');
  const verticalPlayer = game.sides.indexOf('vertical');
  const horizontalColor = game.players[horizontalPlayer].color;
  const verticalColor = game.players[verticalPlayer].color;
  const leftTop = `${margin - 5},${margin}`;
  const leftBottom = `${margin + ((game.size - 1) * xStep) / 2 - 5},${height - margin}`;
  const rightTop = `${width - margin - ((game.size - 1) * xStep) / 2 + 5},${margin}`;
  const rightBottom = `${width - margin + 5},${height - margin}`;
  const borders = `<polyline class="hex-border" points="${leftTop} ${leftBottom}" stroke="${horizontalColor}"/><polyline class="hex-border" points="${rightTop} ${rightBottom}" stroke="${horizontalColor}"/><polyline class="hex-border" points="${leftTop} ${rightTop}" stroke="${verticalColor}"/><polyline class="hex-border" points="${leftBottom} ${rightBottom}" stroke="${verticalColor}"/>`;
  const winning = new Set(game.winningPath);
  const cells = game.board
    .map((owner, cell) => {
      const row = Math.floor(cell / game.size);
      const column = cell % game.size;
      const cx = margin + radius + column * xStep + row * (xStep / 2);
      const cy = margin + radius + row * yStep;
      const available = owner === null && !game.done && !game.swap.available;
      const player = owner === null ? null : game.players[owner];
      const label =
        owner === null
          ? t('hex.emptyCell', { row: formatNumber(row + 1), column: formatNumber(column + 1) })
          : t('hex.occupiedCell', {
              player: displayPlayerName(player),
              row: formatNumber(row + 1),
              column: formatNumber(column + 1),
            });
      const classes = [
        'hex-cell',
        owner !== null ? 'occupied' : '',
        game.lastMove === cell ? 'last' : '',
        winning.has(cell) ? 'winning' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `<polygon class="${classes}" points="${points(cx, cy, radius - 2)}" ${player ? `fill="${player.color}"` : ''} aria-label="${escapeHtml(label)}" ${available ? `tabindex="0" role="button" data-hex-cell="${cell}"` : ''}/>`;
    })
    .join('');
  return `<svg class="hex-board" viewBox="0 0 ${width} ${height}" role="group" aria-label="${t(game.done ? 'game.finalBoard' : 'hex.board')}">${borders}${cells}</svg>`;
}

function renderSwapChoice(game) {
  if (!game.swap.available) return '';
  return `<section class="hex-swap" role="group" aria-labelledby="hex-swap-title"><h2 id="hex-swap-title">${t('hex.swap.prompt')}</h2><p>${t('hex.swap.description')}</p><div><button data-action="hex-swap">${t('hex.swap.swap')}</button><button data-action="hex-keep">${t('hex.swap.keep')}</button></div></section>`;
}

function renderResult(game) {
  return renderResultDialog(
    [1, 0].map((index) => ({
      index,
      resultKey: game.winner === index ? 'win' : 'loss',
      scores: [],
      actions: [
        { action: 'view-final-board', label: t('game.viewFinalBoard') },
        { action: 'hex-rematch', label: t('game.rematch') },
        { action: 'hex-menu', label: t('common.menu') },
      ],
    })),
  );
}

export function renderHexGame(game, settings, gameOver = false, openColorSelectors = new Set()) {
  const announcement = game.done
    ? t('hex.winAnnouncement', { player: displayPlayerName(game.players[game.winner]) })
    : game.swap.available
      ? t('hex.swap.announcement', { player: displayPlayerName(game.players[game.turn]) })
      : t('game.yourTurn');
  const options = game.done
    ? ''
    : `<div class="tools"><button class="game-options-trigger" data-action="open-hex-options" aria-haspopup="dialog" aria-controls="game-options">${t('game.options')}</button></div><dialog id="game-options" class="game-options" aria-labelledby="game-options-title">${renderGameOptions(settings, game.firstMove !== null, 'hex.menu')}</dialog>`;
  return `<div class="game hex-game">${renderPanel(game, 1, openColorSelectors, gameOver)}<div class="boardwrap hex-boardwrap">${renderHexBoard(game)}${renderSwapChoice(game)}<p class="sr-only" role="status" aria-live="polite">${announcement}</p></div>${renderPanel(game, 0, openColorSelectors, gameOver)}${options}${gameOver ? renderResult(game) : ''}</div>`;
}

export function renderHexMenu(hasActiveGame, random = Math.random) {
  return `<div class="center menu-page">${renderPaperDetails(random)}<h1>Hex</h1><p class="game-alias">${t('catalog.hex.subtitle')}</p><p class="note">${t('hex.tagline')}</p><div class="menu">${hasActiveGame ? `<button data-action="hex-resume">${t('menu.resume')}</button>` : ''}<button data-action="hex-new">${t('menu.new')}</button><button data-action="hex-players">${t('menu.players')}</button><button data-action="hex-rules">${t('menu.rules')}</button><button data-action="catalog">${t('menu.catalog')}</button></div></div>`;
}

export function renderHexPlayers(store) {
  const ranked = rankedHexPlayers(store, getLocale());
  const content = ranked.length
    ? ranked
        .map(({ player, stats }) => {
          const rate = Math.round((stats.wins / stats.rows.length) * 100);
          return `<button data-hex-player="${escapeHtml(player.id)}">${escapeHtml(displayPlayerName(player))}<br><small>${plural('players.wins', stats.wins)} · ${plural('players.games', stats.rows.length)} · ${t('players.winRate', { value: formatNumber(rate) })}</small></button>`;
        })
        .join('')
    : `<p>${t('players.empty')}</p>`;
  return `<h2>${t('players.title')}</h2><div class="history">${content}</div><button data-action="hex-menu">${t('common.back')}</button>`;
}

export function renderHexPlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  if (!player) return null;
  const stats = hexPlayerStats(store, id);
  const rows = stats.rows
    .slice()
    .reverse()
    .map((entry) => {
      const opponent = entry.players.find((candidate) => candidate.id !== id);
      const result = entry.winnerId === id ? 'win' : 'loss';
      return `<article>${escapeHtml(displayPlayerName(opponent))} · ${t(`players.result.${result}`)}<br><small>${formatDate(entry.date)} · ${formatNumber(entry.size)} × ${formatNumber(entry.size)}</small></article>`;
    })
    .join('');
  const rate = stats.rows.length ? Math.round((stats.wins / stats.rows.length) * 100) : 0;
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', stats.wins)} · ${plural('players.losses', stats.losses)}<br>${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${rows}</div><button data-action="hex-players">${t('common.back')}</button>`;
}

function ruleDiagram(kind) {
  const stones =
    kind === 'place'
      ? '<i></i>'
      : kind === 'connect'
        ? '<i></i><i></i><i></i>'
        : kind === 'path'
          ? '<i></i><i></i><i></i><i></i>'
          : '<i></i><b>⇄</b>';
  return `<div class="hex-rule-diagram ${kind}" aria-hidden="true">${stones}</div>`;
}

export function renderHexRules() {
  const keys = ['place', 'connect', 'path', 'swap'];
  const steps = keys
    .map(
      (key, index) =>
        `<article class="rules-step"><div class="rules-illustration">${ruleDiagram(key)}</div><div class="rules-copy"><h3><span>${index + 1}.</span> ${t(`hex.rules.${key}.title`)}</h3><p>${t(`hex.rules.${key}.body`)}</p></div></article>`,
    )
    .join('');
  return `<section class="static-page rules-page"><header><h2>${t('hex.rules.title')}</h2><p class="rules-tagline">${t('hex.rules.tagline')}</p></header><div class="rules-steps">${steps}</div><button data-action="hex-menu">${t('common.back')}</button></section>`;
}
