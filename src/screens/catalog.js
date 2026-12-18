import { games } from '../games/registry.js';
import { t } from '../i18n.js';
import { escapeHtml } from '../utils.js';
import { renderPaperDetails } from './menu.js';

function renderGameCard(game) {
  const description = t(game.descriptionKey);
  if (game.status === 'coming-soon') {
    return `<article class="game-card coming-soon" aria-labelledby="game-${game.id}"><span class="game-status">${t('catalog.comingSoon')}</span><h2 id="game-${game.id}">${escapeHtml(game.title)}</h2><p>${description}</p></article>`;
  }

  return `<button class="game-card" data-action="open-game" data-game="${game.id}"><span class="game-card-title">${escapeHtml(game.title)}</span><span class="game-card-subtitle">${description}</span></button>`;
}

export function renderCatalog(random = Math.random) {
  const cards = games.map((game) => renderGameCard(game)).join('');
  return `<div class="center catalog-page">${renderPaperDetails(random)}<header><h1>Paper &amp; Pencil Games</h1></header><div class="game-catalog">${cards}</div><nav class="catalog-links" aria-label="${t('catalog.more')}"><button data-action="settings">${t('settings.title')}</button><button data-action="credits">${t('credits.title')}</button></nav></div>`;
}
