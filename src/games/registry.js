import { t } from '../i18n.js';

export const gameIds = {
  dotsAndBoxes: 'dots-and-boxes',
  ticTacToe: 'tic-tac-toe',
  hex: 'hex',
  sprouts: 'sprouts',
  hangman: 'hangman',
  battleship: 'battleship',
  paperSoccer: 'paper-soccer',
  racetrack: 'racetrack',
  fourInARow: 'four-in-a-row',
  rabbitRace: 'rabbit-race',
};

// Enabling color shows the setup palette. The game must use that color to display it in play.
export const games = [
  {
    id: gameIds.dotsAndBoxes,
    playerSetup: { name: true, color: true },
    title: 'Dots & Boxes',
    descriptionKey: 'catalog.dots.description',
    status: 'available',
    entryPath: '/games/dots-and-boxes',
  },
  {
    id: gameIds.ticTacToe,
    playerSetup: { name: true, color: true },
    title: 'Tic-Tac-Toe',
    descriptionKey: 'catalog.ticTacToe.description',
    status: 'available',
    entryPath: '/games/tic-tac-toe',
  },
  {
    id: gameIds.hex,
    playerSetup: { name: true, color: true },
    title: 'Hex',
    descriptionKey: 'catalog.hex.description',
    status: 'available',
    entryPath: '/games/hex',
  },
  {
    id: gameIds.sprouts,
    playerSetup: { name: true, color: true },
    title: 'Sprouts',
    descriptionKey: 'catalog.sprouts.description',
    status: 'available',
    entryPath: '/games/sprouts',
  },
  {
    id: gameIds.hangman,
    playerSetup: { name: true, color: false },
    get title() {
      return t('hangman.title');
    },
    descriptionKey: 'catalog.hangman.description',
    status: 'available',
    entryPath: '/games/hangman',
  },
  {
    id: gameIds.battleship,
    playerSetup: { name: true, color: false },
    title: 'Sea Battle',
    descriptionKey: 'catalog.battleship.description',
    status: 'available',
    entryPath: '/games/battleship',
  },
  {
    id: gameIds.paperSoccer,
    playerSetup: { name: true, color: true },
    get title() {
      return t('soccer.title');
    },
    descriptionKey: 'catalog.soccer.description',
    status: 'available',
    entryPath: '/games/paper-soccer',
  },
  {
    id: gameIds.racetrack,
    playerSetup: { name: true, color: true },
    title: 'Racetrack',
    descriptionKey: 'catalog.race.description',
    status: 'available',
    entryPath: '/games/racetrack',
  },
  {
    id: gameIds.fourInARow,
    playerSetup: { name: true, color: true },
    get title() {
      return t('four.title');
    },
    descriptionKey: 'catalog.four.description',
    status: 'available',
    entryPath: '/games/four-in-a-row',
  },
  {
    id: gameIds.rabbitRace,
    playerSetup: { name: true, color: false },
    title: 'Rabbit Race',
    descriptionKey: 'rabbit.tagline',
    status: 'available',
    entryPath: '/games/rabbit-race',
  },
];

export function gameById(id) {
  return games.find((game) => game.id === id);
}

export function gameActionPrefix(id) {
  return id === gameIds.dotsAndBoxes ? '' : `${id}-`;
}
