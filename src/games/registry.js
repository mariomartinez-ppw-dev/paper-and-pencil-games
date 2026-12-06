export const gameIds = {
  dotsAndBoxes: 'dots-and-boxes',
  ticTacToe: 'tic-tac-toe',
  hex: 'hex',
};

export const games = [
  {
    id: gameIds.dotsAndBoxes,
    title: 'Dots & Boxes',
    subtitleKey: 'catalog.dots.subtitle',
    status: 'available',
    entryPath: '/games/dots-and-boxes',
  },
  {
    id: gameIds.ticTacToe,
    title: 'Tic-Tac-Toe',
    subtitleKey: 'catalog.ticTacToe.subtitle',
    status: 'available',
    entryPath: '/games/tic-tac-toe',
  },
  {
    id: gameIds.hex,
    title: 'Hex',
    subtitleKey: 'catalog.hex.subtitle',
    status: 'available',
    entryPath: '/games/hex',
  },
];

export function gameById(id) {
  return games.find((game) => game.id === id);
}
