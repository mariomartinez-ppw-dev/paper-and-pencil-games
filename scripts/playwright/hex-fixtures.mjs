import { applyAction, createGame, fire, placeFleet } from '../../src/games/battleship/Game.js';
import {
  createGame as createPaperSoccerGame,
  playMove as playPaperSoccerMove,
} from '../../src/games/paper-soccer/Game.js';

const players = [
  { id: 'qa-alice', name: 'Alice', color: '#FF004D' },
  { id: 'qa-bob', name: 'Bob', color: '#29ADFF' },
];

function emptyGameStore() {
  return { history: [], last: players.map((player) => ({ ...player })) };
}

function hexGame({
  size,
  entries,
  first = 0,
  turn = first,
  sides = ['horizontal', 'vertical'],
  swap = { available: false, decided: true, decision: 'keep' },
  firstMove = entries[0]?.[0] ?? null,
  lastMove = entries.at(-1)?.[0] ?? null,
  winner = null,
  winningPath = [],
  done = false,
}) {
  const board = Array(size * size).fill(null);
  for (const [cell, owner] of entries) board[cell] = owner;
  return {
    size,
    players: players.map((player) => ({ ...player })),
    date: '2026-12-06T12:00:00.000Z',
    first,
    turn,
    board,
    sides,
    swap,
    firstMove,
    lastMove,
    winner,
    winningPath,
    done,
  };
}

function store({
  language,
  theme,
  active,
  completed,
  history = [],
  dotsCompleted,
  ticTacToeCompleted,
  hangmanCompleted,
}) {
  const hex = emptyGameStore();
  if (active) hex.active = active;
  if (completed) hex.completed = completed;
  hex.history = history;
  const dotsAndBoxes = emptyGameStore();
  if (dotsCompleted) dotsAndBoxes.completed = dotsCompleted;
  const hangman = emptyGameStore();
  if (hangmanCompleted) hangman.completed = hangmanCompleted;
  const ticTacToe = emptyGameStore();
  if (ticTacToeCompleted) {
    ticTacToe.completed = ticTacToeCompleted;
    ticTacToe.session = {
      playerIds: players.map((player) => player.id),
      wins: [1, 0],
      draws: 0,
    };
  }
  return {
    version: 1,
    settings: {
      language,
      theme,
      sound: false,
      ambient: false,
      vibration: false,
    },
    players: players.map((player) => ({ ...player })),
    games: {
      dotsAndBoxes,
      ticTacToe,
      hex,
      hangman,
    },
  };
}

const active7 = hexGame({
  size: 7,
  entries: [
    [0, 0],
    [7, 1],
    [1, 0],
    [8, 1],
    [2, 0],
    [9, 1],
  ],
  turn: 0,
});

const active9 = hexGame({
  size: 9,
  entries: [
    [40, 1],
    [31, 0],
    [41, 1],
    [32, 0],
    [42, 1],
    [33, 0],
  ],
  first: 1,
  turn: 1,
});

const swapPending = hexGame({
  size: 7,
  entries: [[24, 0]],
  turn: 1,
  swap: { available: true, decided: false, decision: null },
});

const winningPath = [21, 22, 23, 24, 25, 26, 27];
const completed = hexGame({
  size: 7,
  entries: [...winningPath.map((cell) => [cell, 0]), [0, 1], [8, 1], [16, 1], [32, 1], [40, 1]],
  turn: 0,
  lastMove: 24,
  winner: 0,
  winningPath,
  done: true,
});

const dotsCompleted = {
  n: 2,
  players: players.map((player) => ({ ...player })),
  date: '2026-12-06T12:00:00.000Z',
  first: 0,
  turn: 0,
  edges: { 'h-0-0': 0, 'h-1-0': 1, 'v-0-0': 0, 'v-0-1': 0 },
  lastMove: 'v-0-1',
  boxes: { '0-0': 0 },
  scores: [1, 0],
  streak: 0,
  done: true,
};

const ticTacToeCompleted = {
  players: players.map((player) => ({ ...player })),
  xPlayer: 0,
  turn: 0,
  board: [0, 0, 0, 1, 1, null, null, null, null],
  winner: 0,
  winningLine: [0, 1, 2],
  done: true,
};

const hangmanCompleted = {
  word: 'ABC',
  players: players.map((player) => ({ ...player })),
  proposer: 1,
  guesser: 0,
  guessed: ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'],
  errors: 8,
  maxErrors: 8,
  done: true,
  winner: 1,
  turn: 0,
};

function finishedBattleshipStore() {
  const fixture = store({ language: 'en', theme: 'light' });
  const fleet = [
    { id: 'cruiser', cells: [0, 1, 2] },
    { id: 'destroyer', cells: [12, 13] },
    { id: 'patrolBoat', cells: [24, 25] },
  ];
  let active = createGame({ size: 6 });
  for (const player of [0, 1]) {
    active = applyAction(active, placeFleet(player, fleet)).state;
  }
  for (const [index, cell] of fleet.flatMap((ship) => ship.cells).entries()) {
    active = applyAction(active, fire(0, cell)).state;
    if (active.phase === 'battle') active = applyAction(active, fire(1, 28 + index)).state;
  }
  fixture.games.battleship = { active, options: active.options };
  return fixture;
}

function finishedPaperSoccerStore() {
  const fixture = store({ language: 'es', theme: 'light' });
  const ownGoal = [4, 3, 2, 1, 0, -1].map((y) => [4, y]);
  const completed = ownGoal.reduce(playPaperSoccerMove, createPaperSoccerGame(0));
  fixture.games.paperSoccer = { completed: { ...completed, players: fixture.players } };
  return fixture;
}

export const hexFixtures = {
  battleshipCompleted: finishedBattleshipStore(),
  paperSoccerCompleted: finishedPaperSoccerStore(),
  desktop7: store({ language: 'en', theme: 'light', active: active7 }),
  mobile9: store({ language: 'es', theme: 'dark', active: active9 }),
  swapPending: store({ language: 'en', theme: 'light', active: swapPending }),
  swapPendingDark: store({ language: 'en', theme: 'dark', active: swapPending }),
  completed: store({
    language: 'en',
    theme: 'light',
    completed,
    history: [
      {
        players: completed.players.map((player) => ({ ...player })),
        winnerId: players[0].id,
        size: 7,
        sides: completed.sides.slice(),
        swapDecision: 'keep',
        date: completed.date,
      },
    ],
  }),
  dotsCompleted: store({ language: 'en', theme: 'light', dotsCompleted }),
  ticTacToeCompleted: store({ language: 'en', theme: 'dark', ticTacToeCompleted }),
  hangmanCompleted: store({ language: 'en', theme: 'light', hangmanCompleted }),
};
