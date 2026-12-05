import { games } from '../games/registry.js';
import { t } from '../i18n.js';
import { renderPaperDetails } from './menu.js';

function renderGameCard(game, hasActiveGame) {
  const subtitle = t(game.subtitleKey);
  if (game.status === 'coming-soon') {
    return `<article class="game-card coming-soon" aria-labelledby="game-${game.id}"><span class="game-status">${t('catalog.comingSoon')}</span><h2 id="game-${game.id}">${game.title}</h2><p>${subtitle}</p></article>`;
  }

  const active = hasActiveGame
    ? `<span class="game-status active">${t('catalog.inProgress')}</span>`
    : '';
  return `<button class="game-card" data-action="open-game" data-game="${game.id}">${active}<span class="game-card-title">${game.title}</span><span class="game-card-subtitle">${subtitle}</span></button>`;
}

export function renderCatalog(activeGames = {}, random = Math.random) {
  const cards = games.map((game) => renderGameCard(game, Boolean(activeGames[game.id]))).join('');
  return `<div class="center catalog-page">${renderPaperDetails(random)}<header><h1>Paper &amp; Pencil Games</h1><p class="note">${t('catalog.tagline')}</p></header><div class="game-catalog">${cards}</div><nav class="catalog-links" aria-label="${t('catalog.more')}"><button data-action="settings">${t('menu.settings')}</button><button data-action="credits">${t('menu.credits')}</button></nav></div>`;
}
