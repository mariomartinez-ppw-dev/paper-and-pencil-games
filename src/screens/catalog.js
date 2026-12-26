import { renderGameIcon } from '../game/game-picker.js';
import { gameProgressDetail } from '../game/messages.js';
import { gameActionPrefix, gameById, games } from '../games/registry.js';
import { t } from '../i18n.js';
import { escapeHtml } from '../utils.js';
import { renderPaperDetails } from './menu.js';

function renderGameCard(game, active) {
  const description = t(game.descriptionKey);
  if (game.status === 'coming-soon') {
    return `<article class="game-card coming-soon" aria-labelledby="game-${game.id}"><span class="game-status">${t('catalog.comingSoon')}</span><h2 id="game-${game.id}">${escapeHtml(game.title)}</h2><p>${description}</p></article>`;
  }

  const title = `<span class="game-card-title">${escapeHtml(game.title)}</span>`;
  const subtitle = `<span class="game-card-subtitle">${description}</span>`;
  const progress = active ? t('catalog.cardInProgress') : '';
  return `<button class="game-card" data-action="open-game" data-game="${game.id}">${renderGameIcon(game.id)}${title}${subtitle}<span class="game-card-progress">${progress}</span></button>`;
}

function renderContinue(game, active) {
  const title = t('catalog.continue', { game: game.title });
  const detail = gameProgressDetail(active) || t('catalog.inProgress');
  return `<button class="game-card game-card-continue" data-action="${gameActionPrefix(game.id)}resume" data-game="${game.id}">${renderGameIcon(game.id)}<span class="game-card-continue-copy"><span class="game-card-title">${escapeHtml(title)}</span><span class="game-card-subtitle">${escapeHtml(detail)}</span></span></button>`;
}

export function renderCatalog(random = Math.random, { activeGames = new Map(), recentId } = {}) {
  const recent = activeGames.get(recentId);
  const continueCard = recent ? renderContinue(gameById(recentId), recent) : '';
  const cards = games.map((game) => renderGameCard(game, activeGames.has(game.id))).join('');
  return `<div class="center catalog-page">
    ${renderPaperDetails(random)}
    <header>
      <h1>Paper &amp; Pencil Games</h1>
      <button type="button" class="catalog-settings" data-action="settings" aria-label="${t('settings.title')}">
        <svg viewBox="-2 0 28 28" width="27" height="27" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <path d="m10 2-.6 3-1.7.8-2.6-1.5-2.8 2.8 1.5 2.6L3 11.4 0 12v4l3 .6.8 1.7-1.5 2.6 2.8 2.8 2.6-1.5 1.7.8.6 3h4l.6-3 1.7-.8 2.6 1.5 2.8-2.8-1.5-2.6.8-1.7 3-.6v-4l-3-.6-.8-1.7 1.5-2.6-2.8-2.8-2.6 1.5-1.7-.8L14 2Z"/>
          <circle cx="12" cy="14" r="3.7"/>
        </svg>
      </button>
    </header>
    <div class="catalog-games">${continueCard}<div class="game-catalog">${cards}</div></div>
  </div>`;
}
