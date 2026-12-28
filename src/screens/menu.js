import { t } from '../i18n.js';
import { gameActionPrefix, gameById, gameIds } from '../games/registry.js';
import { renderRabbitIconDrawing } from '../games/rabbit-race/icon.js';
import { renderGameIcon, renderIconSvg } from '../game/game-picker.js';
import { renderBattleshipMenuIcon } from '../games/battleship/menu-icon.js';
import { renderDotsMenuIcon } from '../games/dots-and-boxes/menu-icon.js';
import { renderFourInARowMenuIcon } from '../games/four-in-a-row/menu-icon.js';
import { renderHangmanMenuIcon } from '../games/hangman/menu-icon.js';
import { renderHexMenuIcon } from '../games/hex/menu-icon.js';
import { renderPaperSoccerMenuIcon } from '../games/paper-soccer/menu-icon.js';
import { renderRacetrackMenuIcon } from '../games/racetrack/menu-icon.js';
import { renderTicTacToeMenuIcon } from '../games/tic-tac-toe/menu-icon.js';
import { gameProgressDetail } from '../game/messages.js';
import { renderGameOptionsDialog } from '../game/view.js';
import { escapeHtml } from '../utils.js';

const menuIcons = {
  [gameIds.rabbitRace]: () => renderIconSvg(renderRabbitIconDrawing(true)),
  [gameIds.fourInARow]: renderFourInARowMenuIcon,
  [gameIds.dotsAndBoxes]: renderDotsMenuIcon,
  [gameIds.battleship]: renderBattleshipMenuIcon,
  [gameIds.ticTacToe]: renderTicTacToeMenuIcon,
  [gameIds.paperSoccer]: renderPaperSoccerMenuIcon,
  [gameIds.racetrack]: renderRacetrackMenuIcon,
  [gameIds.hex]: renderHexMenuIcon,
  [gameIds.sprouts]: () => renderGameIcon(gameIds.sprouts),
  [gameIds.hangman]: renderHangmanMenuIcon,
};

const paperPages = [
  {
    crease: { x: 57, y: -9, height: 116, angle: 12 },
    texture: 'water-ring',
    marks: [
      { type: 'note', textKey: 'paperNote.page12', x: 4, y: 7, size: 15, angle: -10 },
      { type: 'sketch', content: 'star-trail', x: 88, y: 24, size: 42, angle: 8 },
      { type: 'note', textKey: 'paperNote.homework', x: 55, y: 93, size: 15, angle: 7 },
    ],
  },
  {
    crease: { x: 19, y: 4, height: 108, angle: -8 },
    texture: 'corner-fold',
    marks: [
      { type: 'sketch', content: 'clouds', x: 5, y: 9, size: 50, angle: -5 },
      { type: 'note', content: 'M. + ?', x: 78, y: 20, size: 17, angle: 9 },
      { type: 'sketch faded', content: 'butterflies', x: 82, y: 88, size: 43, angle: -12 },
      { type: 'note faded', textKey: 'paperNote.friday', x: 7, y: 91, size: 14, angle: -4 },
    ],
  },
  {
    crease: { x: 76, y: -7, height: 119, angle: 7 },
    texture: 'erased-smudge',
    marks: [
      { type: 'note', content: '12, 24, 48, …', x: 8, y: 8, size: 15, angle: -7 },
      { type: 'sketch', content: 'sun', x: 86, y: 23, size: 33, angle: 3 },
      { type: 'sketch faded', content: 'tic-tac-toe', x: 4, y: 87, size: 43, angle: 6 },
      { type: 'note crossed', content: 'Alex', x: 68, y: 94, size: 16, angle: -5 },
    ],
  },
  {
    crease: { x: 38, y: 8, height: 103, angle: -13 },
    texture: 'worn-edge',
    marks: [
      { type: 'note', textKey: 'paperNote.colors', x: 6, y: 8, size: 15, angle: -8 },
      { type: 'sketch', content: 'moon', x: 87, y: 22, size: 29, angle: 11 },
      { type: 'sketch', content: 'leaf', x: 5, y: 89, size: 37, angle: -15 },
      { type: 'sketch faded', content: 'sprouts', x: 72, y: 94, size: 47, angle: 5 },
    ],
  },
  {
    crease: { x: 68, y: 2, height: 111, angle: -5 },
    texture: 'water-ring-low',
    marks: [
      { type: 'note faded', textKey: 'paperNote.page34', x: 6, y: 8, size: 14, angle: -6 },
      { type: 'sketch', content: 'half-sun', x: 92, y: 24, size: 36, angle: -2 },
      { type: 'note', content: '3 + 9 +', x: 5, y: 92, size: 16, angle: 8 },
    ],
  },
];

const sketches = {
  'star-trail':
    '<svg viewBox="0 0 76 44"><path d="M18 4l4 11 12 1-10 7 4 12-10-7-10 7 4-12-10-7 12-1zM48 10l2 6 7 1-5 4 2 6-6-4-6 4 2-6-5-4 7-1zM66 25l1 4 5 1-4 3 2 5-4-3-4 3 1-5-4-3 5-1z"/></svg>',
  clouds:
    '<svg viewBox="0 0 88 50"><path d="M2 37c7 2 11-1 11-5-1-7 8-11 14-6 4-13 22-7 20 4 12-2 15 12 7 14-12 2-37-1-52-7M60 17c4 1 6-1 6-3-1-4 5-6 8-3 3-7 12-3 11 4 5-1 7 5 3 7-7 1-19-1-28-5"/></svg>',
  butterflies:
    '<svg viewBox="0 0 76 50"><path d="M27 22C20 6 8 9 10 19c2 6 9 7 17 6M29 22C37 8 48 11 46 21c-2 5-9 6-17 4M27 25c-6 2-12 7-8 12 4 4 8-4 9-10M30 25c6 3 11 8 7 13-4 3-7-4-8-11M28 18c-1 8 0 15 2 22M59 12c-4-8-10-6-8 0 1 3 4 4 8 3M61 12c4-7 10-4 7 1-1 3-4 3-7 2M60 10v12M68 34c-3-5-7-4-6 0 1 2 3 3 6 2M69 34c3-4 7-2 5 2-1 1-3 1-5 0M68 32l1 8"/></svg>',
  sun: '<svg viewBox="0 0 54 54"><path d="M19 27c0-12 17-13 18-1 1 11-16 13-18 1M27 3v9M27 42v8M4 27h9M41 27h9M10 10l7 7M38 38l6 6M44 9l-7 8"/></svg>',
  'tic-tac-toe':
    '<svg viewBox="0 0 58 52"><path d="M20 4l-2 44M39 5l1 43M5 18c16-1 33 1 49 0M4 35c15 2 35-1 51 1M8 7l8 7M16 7l-8 7M25 23c8-5 12 8 5 10-7 1-10-7-5-10M44 39l9 9M52 39l-8 9"/></svg>',
  sprouts:
    '<svg viewBox="0 0 78 48"><path d="M10 30C2 9 31 5 34 20c3 13-17 11-13 22M34 20c9-12 32-12 34 2 2 13-18 15-27 7M41 29c-4 8 5 13 13 10"/><g class="sketch-dots"><circle cx="10" cy="30" r="2"/><circle cx="34" cy="20" r="2"/><circle cx="68" cy="22" r="2"/><circle cx="21" cy="42" r="2"/><circle cx="41" cy="29" r="2"/></g></svg>',
  moon: '<svg viewBox="0 0 48 52"><path d="M35 5c-20 5-22 34 0 41C10 53 2 17 22 7c5-3 10-3 13-2z"/></svg>',
  leaf: '<svg viewBox="0 0 58 46"><path d="M5 39C11 13 31 6 52 7 45 29 27 40 6 40M9 37c13-10 22-16 37-25M23 27l-1-11M32 21l7 7"/></svg>',
  'half-sun':
    '<svg viewBox="0 0 54 54"><path d="M16 30c2-13 20-13 22 0M27 5v9M7 20l8 4M47 20l-8 4M13 8l7 8M41 8l-7 8"/></svg>',
};

function jitter(random, amount) {
  return (random() * 2 - 1) * amount;
}

function styleFor(mark, random) {
  const x = mark.x + jitter(random, 2.5);
  const y = mark.y + jitter(random, 1.5);
  const size = mark.size * (0.92 + random() * 0.16);
  const angle = mark.angle + jitter(random, 3);
  return `--mark-x:${x.toFixed(2)}%;--mark-y:${y.toFixed(2)}%;--mark-size:${size.toFixed(2)}px;--mark-angle:${angle.toFixed(2)}deg`;
}

function renderMark(mark, random) {
  const content = mark.type.includes('sketch')
    ? sketches[mark.content]
    : escapeHtml(mark.textKey ? t(mark.textKey) : mark.content);
  const sketchName = mark.type.includes('sketch') ? ` data-sketch="${mark.content}"` : '';
  return `<span class="paper-mark ${mark.type}"${sketchName} style="${styleFor(mark, random)}">${content}</span>`;
}

export function renderPaperDetails(random = Math.random) {
  const page = paperPages[Math.floor(random() * paperPages.length)];
  const creaseX = page.crease.x + jitter(random, 3);
  const creaseAngle = page.crease.angle + jitter(random, 2);
  const creaseStyle = `--crease-x:${creaseX.toFixed(2)}%;--crease-y:${page.crease.y}%;--crease-height:${page.crease.height}%;--crease-angle:${creaseAngle.toFixed(2)}deg`;
  const marks = page.marks.map((mark) => renderMark(mark, random)).join('');
  return `<div class="paper-details" aria-hidden="true"><span class="paper-crease" style="${creaseStyle}"></span><span class="paper-texture ${page.texture}"></span>${marks}</div>`;
}

export function renderGameMenu(
  gameId,
  activeGame,
  settings,
  random = Math.random,
  dialogOptions = {},
) {
  const game = gameById(gameId);
  const prefix = gameActionPrefix(gameId);
  const renderIcon = menuIcons[gameId];
  const icon = renderIcon
    ? `<button type="button" class="menu-icon-replay" aria-label="${escapeHtml(t('menu.replayIconAnimation'))}">${renderIcon(activeGame)}</button>`
    : renderGameIcon(gameId);
  const className = gameId === gameIds.hangman ? ' hangman-menu' : '';
  const button = (action, key) => `<button data-action="${prefix}${action}">${t(key)}</button>`;
  const detail = gameProgressDetail(activeGame);
  const resumeLabel = t('menu.resume');
  const resumeCopy = detail
    ? `<span id="menu-resume-label">${resumeLabel}</span><span id="menu-resume-detail" class="menu-resume-detail note">${escapeHtml(detail)}</span>`
    : resumeLabel;
  const resumeDescription = detail
    ? ' aria-labelledby="menu-resume-label" aria-describedby="menu-resume-detail"'
    : '';
  const resume = activeGame
    ? `<button class="menu-primary"${resumeDescription} data-action="${prefix}resume">${resumeCopy}</button>`
    : '';
  const newGame = activeGame
    ? button('new', 'menu.new')
    : `<button class="menu-primary" data-action="${prefix}new">${t('menu.new')}</button>`;
  const trigger = `<button data-action="open-game-options" aria-haspopup="dialog" aria-controls="game-options">${t('game.options')}</button>`;
  const options = renderGameOptionsDialog(settings, { ...dialogOptions, gameId, fromMenu: true });
  return `<div class="center menu-page${className}">
    ${renderPaperDetails(random)}
    <header>${icon}<h1>${escapeHtml(game.title)}</h1><p class="note">${t(game.descriptionKey)}</p></header>
    <div class="menu">${resume}${newGame}${trigger}${button('players', 'players.title')}${button('rules', 'menu.rules')}</div>
    <button data-action="catalog">${t('menu.catalog')}</button>
  </div>${options}`;
}

export function renderMenu(activeGame, random, settings) {
  return renderGameMenu(gameIds.dotsAndBoxes, activeGame, settings, random);
}
