import { games, gameIds } from '../games/registry.js';
import { t } from '../i18n.js';
import { escapeHtml } from '../utils.js';

const drawings = {
  [gameIds.racetrack]:
    '<path d="M2.8 15.8v-2.5q0-1 1.1-1.3l3.1-.6 2.5-3.8q.6-.8 1.5-.8h4.9q.8 0 1.4.8l2.2 3.5 1.4.7q.7.4.7 1.2v2.8h-2.4m-4 0H9.1m-4 0H2.8M8 11.3h10.9m-5.6-4.4v4.4"/><circle cx="7.1" cy="15.8" r="2"/><circle cx="17.2" cy="15.8" r="2"/>',
  [gameIds.dotsAndBoxes]:
    '<path d="M5 6q7-.7 14-.2M5 6q-.5 6 0 12"/><g fill="currentColor" stroke="none"><circle cx="5" cy="6" r="1.65"/><circle cx="19" cy="5.8" r="1.6"/><circle cx="5" cy="18" r="1.6"/><circle cx="19" cy="18.3" r="1.65"/></g>',
  [gameIds.ticTacToe]:
    '<path d="M9 3q.3 8-.2 18M16 3q-.3 9 0 18M3 8.7l18 .3M3 15.8l18-.2" opacity=".62"/><path d="m3.4 3.4 3.4 3.3m0-3.4L3.4 6.7m14.7 11.5c2.4-2.4 5 2.1 1.5 3-1.5.4-2.7-1.8-1.5-3Z"/>',
  [gameIds.hex]:
    '<path d="M8 3.9l8.2-.2 4.7 8.4-4.9 8.2-8.1-.2L3.1 12Z"/><path d="m8.6 15 6.1-6.5m-3.1 8 4.5-4.7" opacity=".68"/>',
  [gameIds.sprouts]:
    '<path d="M4.6 15.9Q6.5 4.2 13 9.6q3 2.5 6.4.8"/><g fill="currentColor" stroke="none"><circle cx="4.6" cy="15.9" r="1.65"/><circle cx="11" cy="8.4" r="1.6"/><circle cx="19.4" cy="10.4" r="1.65"/></g>',
  [gameIds.hangman]:
    '<path d="M3 21q5-.5 11 0M7 20.5 7.3 3l11 .2v3.4m-11 1.9 5-5.3"/><path d="M18.2 6.9c3.4 0 3.5 5.2.1 5.1-3.3-.1-3.4-5-.1-5.1Zm.1 5.2-.1 4.5m-2.8-1.5 2.9-1.4 2.6 1.5"/>',
  [gameIds.battleship]:
    '<path d="M3 12.1q9 .4 18-.2l-3.5 5.8-11.2-.1ZM8 12V8.4l7.8-.2 1 3.7M11 8.3V5.2l4-.1M3 20.2q1.5-1 3 0t3 0 3 0 3 0 3 0 3 0"/>',
  [gameIds.paperSoccer]:
    '<path d="M12 2.9c5.2 0 9.1 4 9.1 9.1s-4 9.1-9.1 9.1S2.9 17.2 2.9 12 6.8 2.9 12 2.9Z"/><path d="m12 7.8 4.1 3-1.6 4.8h-5l-1.6-4.8Z" fill="currentColor"/><path d="M12 3.1v1.7m8.5 4.5-1.6.5m-1.5 9.5-1-1.4m-9.6 1.4 1-1.4M3.5 9.3l1.6.5"/>',
};

export function renderGameIcon(id) {
  return `<svg class="game-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${drawings[id]}</svg>`;
}

export function renderProgressDot() {
  return `<span class="game-progress-dot" role="img" aria-label="${t('catalog.inProgress')}"></span>`;
}

export function renderGameSwitcher(currentId, activeGames) {
  const buttons = games
    .filter((game) => game.status === 'available')
    .map(({ id, title }) => {
      const current = id === currentId;
      const active = activeGames?.has(id);
      const name = escapeHtml(title);
      const label = active ? `${name} · ${t('catalog.inProgress')}` : name;
      return `<button type="button" class="game-switch-button" data-action="switch-game" data-game="${id}" aria-label="${label}" title="${label}"${current ? ' aria-current="true" disabled' : ''}>${renderGameIcon(id)}<span class="game-switch-name">${name}</span>${active ? renderProgressDot() : ''}</button>`;
    })
    .join('');
  return `<section class="game-options-section" aria-labelledby="switch-game-title"><h3 id="switch-game-title">${t('game.switch')}</h3><div class="game-switch-row">${buttons}</div></section>`;
}
