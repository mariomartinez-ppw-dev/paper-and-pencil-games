import { t } from '../i18n.js';

export const gameIds = {
  dotsAndBoxes: 'dots-and-boxes',
  ticTacToe: 'tic-tac-toe',
  hex: 'hex',
  sprouts: 'sprouts',
  hangman: 'hangman',
  battleship: 'battleship',
};

export const games = [
  {
    id: gameIds.dotsAndBoxes,
    title: 'Dots & Boxes',
    descriptionKey: 'catalog.dots.description',
    status: 'available',
    entryPath: '/games/dots-and-boxes',
  },
  {
    id: gameIds.ticTacToe,
    title: 'Tic-Tac-Toe',
    descriptionKey: 'catalog.ticTacToe.description',
    status: 'available',
    entryPath: '/games/tic-tac-toe',
  },
  {
    id: gameIds.hex,
    title: 'Hex',
    descriptionKey: 'catalog.hex.description',
    status: 'available',
    entryPath: '/games/hex',
  },
  {
    id: gameIds.sprouts,
    title: 'Sprouts',
    descriptionKey: 'catalog.sprouts.description',
    status: 'available',
    entryPath: '/games/sprouts',
  },
  {
    id: gameIds.hangman,
    get title() {
      return t('hangman.title');
    },
    descriptionKey: 'catalog.hangman.description',
    status: 'available',
    entryPath: '/games/hangman',
  },
  {
    id: gameIds.battleship,
    title: 'Sea Battle',
    descriptionKey: 'catalog.battleship.description',
    status: 'available',
    entryPath: '/games/battleship',
  },
];

export function gameById(id) {
  return games.find((game) => game.id === id);
}

export function gameActionPrefix(id) {
  return id === gameIds.dotsAndBoxes ? '' : `${id}-`;
}
