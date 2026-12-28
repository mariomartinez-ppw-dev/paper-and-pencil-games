import { boat, waves } from '../games/battleship/icon-drawing.js';
import { renderFourInARowIconDrawing } from '../games/four-in-a-row/icon-drawing.js';
import { renderHexIconDrawing } from '../games/hex/icon-drawing.js';
import { renderRabbitIconDrawing } from '../games/rabbit-race/icon.js';
import { body, renderRacetrackWheels } from '../games/racetrack/icon-drawing.js';
import { renderSproutsIconDrawing } from '../games/sprouts/icon-drawing.js';
import { games, gameIds } from '../games/registry.js';
import { t } from '../i18n.js';
import { escapeHtml } from '../utils.js';

export const paperSoccerBall =
  '<path d="M12 2.9c5.2 0 9.1 4 9.1 9.1s-4 9.1-9.1 9.1S2.9 17.2 2.9 12 6.8 2.9 12 2.9Z"/><path d="m12 7.8 4.1 3-1.6 4.8h-5l-1.6-4.8Z" fill="currentColor"/><path d="M12 3.1v1.7m8.5 4.5-1.6.5m-1.5 9.5-1-1.4m-9.6 1.4 1-1.4M3.5 9.3l1.6.5"/>';

export const hangmanDrawing =
  '<path d="M3 21q5-.5 11 0M7 20.5 7.3 3l11 .2v3.4m-11 1.9 5-5.3"/><path d="M18.2 6.9c3.4 0 3.5 5.2.1 5.1-3.3-.1-3.4-5-.1-5.1Zm.1 5.2-.1 4.5m-2.8-1.5 2.9-1.4 2.6 1.5"/>';

const drawings = {
  [gameIds.rabbitRace]: renderRabbitIconDrawing(),
  [gameIds.fourInARow]: renderFourInARowIconDrawing(),
  [gameIds.racetrack]: `<path d="${body}"/>${renderRacetrackWheels()}`,
  [gameIds.dotsAndBoxes]:
    '<path d="M5 6q7-.7 14-.2M5 6q-.5 6 0 12"/><g fill="currentColor" stroke="none"><circle cx="5" cy="6" r="1.65"/><circle cx="19" cy="5.8" r="1.6"/><circle cx="5" cy="18" r="1.6"/><circle cx="19" cy="18.3" r="1.65"/></g>',
  [gameIds.ticTacToe]:
    '<path d="M9 3q.3 8-.2 18M16 3q-.3 9 0 18M3 8.7l18 .3M3 15.8l18-.2" opacity=".62"/><path d="m3.4 3.4 3.4 3.3m0-3.4L3.4 6.7m14.7 11.5c2.4-2.4 5 2.1 1.5 3-1.5.4-2.7-1.8-1.5-3Z"/>',
  [gameIds.hex]: renderHexIconDrawing(),
  [gameIds.sprouts]: renderSproutsIconDrawing(),
  [gameIds.hangman]: hangmanDrawing,
  [gameIds.battleship]: `<path d="${boat}${waves}"/>`,
  [gameIds.paperSoccer]: paperSoccerBall,
};

export function renderGameIcon(id, underlay = '', overlay = '') {
  return renderIconSvg(underlay + drawings[id] + overlay);
}

export function renderIconSvg(drawing) {
  return `<svg class="game-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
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
