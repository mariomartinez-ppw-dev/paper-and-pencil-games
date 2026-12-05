export const gameIds = {
  dotsAndBoxes: 'dots-and-boxes',
  ticTacToe: 'tic-tac-toe',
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
    status: 'coming-soon',
    entryPath: '/games/tic-tac-toe',
  },
];

export function gameById(id) {
  return games.find((game) => game.id === id);
}
