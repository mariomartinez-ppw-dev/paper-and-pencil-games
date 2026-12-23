import { renderGameIcon, renderProgressDot } from '../game/game-picker.js';
import { gameActionPrefix, gameById, gameIds, games } from '../games/registry.js';
import { displayPlayerName, formatNumber, t } from '../i18n.js';
import { escapeHtml } from '../utils.js';
import { renderPaperDetails } from './menu.js';

function renderGameCard(game, active) {
  const description = t(game.descriptionKey);
  if (game.status === 'coming-soon') {
    return `<article class="game-card coming-soon" aria-labelledby="game-${game.id}"><span class="game-status">${t('catalog.comingSoon')}</span><h2 id="game-${game.id}">${escapeHtml(game.title)}</h2><p>${description}</p></article>`;
  }

  const title = `<span class="game-card-title">${escapeHtml(game.title)}</span>`;
  const subtitle = `<span class="game-card-subtitle">${description}</span>`;
  const compact = game.id === gameIds.paperSoccer;
  const copy = compact
    ? `<span class="game-card-copy">${title}${subtitle}</span>`
    : title + subtitle;
  return `<button class="game-card${compact ? ' game-card-compact' : ''}" data-action="open-game" data-game="${game.id}">${renderGameIcon(game.id)}${copy}${active ? renderProgressDot() : ''}</button>`;
}

function continueDetail(game) {
  if (game.phase === 'placement') return t('battleship.place');
  if (game.turn !== 0 && game.turn !== 1) return t('catalog.inProgress');
  const player = game.players?.[game.turn];
  const name = player
    ? displayPlayerName(player)
    : t('common.player', { number: formatNumber(game.turn + 1) });
  return t('catalog.turn', { name });
}

function renderContinue(game, active) {
  const title = t('catalog.continue', { game: game.title });
  return `<button class="game-card game-card-continue" data-action="${gameActionPrefix(game.id)}resume" data-game="${game.id}">${renderGameIcon(game.id)}<span class="game-card-continue-copy"><span class="game-card-title">${escapeHtml(title)}</span><span class="game-card-subtitle">${escapeHtml(continueDetail(active))}</span></span></button>`;
}

export function renderCatalog(random = Math.random, { activeGames = new Map(), recentId } = {}) {
  const recent = activeGames.get(recentId);
  const continueCard = recent ? renderContinue(gameById(recentId), recent) : '';
  const cards = games.map((game) => renderGameCard(game, activeGames.has(game.id))).join('');
  return `<div class="center catalog-page">${renderPaperDetails(random)}<header><h1>Paper &amp; Pencil Games</h1></header><div class="game-catalog">${continueCard}${cards}</div><nav class="catalog-links" aria-label="${t('catalog.more')}"><button data-action="settings">${t('settings.title')}</button><button data-action="credits">${t('credits.title')}</button></nav></div>`;
}
