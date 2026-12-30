import Game from '../../src/game/Game.js';
import * as sea from '../../src/games/battleship/Game.js';
import * as four from '../../src/games/four-in-a-row/Game.js';
import HangmanGame from '../../src/games/hangman/Game.js';
import HexGame from '../../src/games/hex/Game.js';
import * as soccer from '../../src/games/paper-soccer/Game.js';
import * as rabbit from '../../src/games/rabbit-race/Game.js';
import * as race from '../../src/games/racetrack/Game.js';
import SproutsGame from '../../src/games/sprouts/Game.js';
import TicTacToeGame from '../../src/games/tic-tac-toe/Game.js';
import { normalizeStore } from '../../src/state/app-store.js';

const inkPlayers = [
  { id: 'alice', name: 'Alice', color: '#FF004D' },
  { id: 'bob', name: 'Bob', color: '#29ADFF' },
];
export const fixtureGameKeys = {
  'dots-and-boxes': 'dotsAndBoxes',
  'tic-tac-toe': 'ticTacToe',
  hex: 'hex',
  sprouts: 'sprouts',
  hangman: 'hangman',
  battleship: 'battleship',
  'paper-soccer': 'paperSoccer',
  racetrack: 'racetrack',
  'four-in-a-row': 'fourInARow',
  'rabbit-race': 'rabbitRace',
};
const fleet = [
  { id: 'cruiser', cells: [0, 1, 2] },
  { id: 'destroyer', cells: [12, 13] },
  { id: 'patrolBoat', cells: [24, 25] },
];
const seaOptions = { size: 6, salvo: false, peek: true };
export const secret = 'MARIPOSA';

export function makeFixture(game, side, phase, progress, { legacy = false } = {}) {
  const players = ['hangman', 'battleship'].includes(game)
    ? inkPlayers.map(({ id, name }) => ({ id, name }))
    : inkPlayers;
  const history = [
    {
      date: '2026-12-06T12:00:00.000Z',
      players,
      winnerId: 'alice',
      scores: [3, 1],
      reason: 'goal',
    },
    { date: '2026-12-06T12:10:00.000Z', players, winnerId: null, scores: [2, 2] },
  ];
  const store = normalizeStore({
    settings: { language: 'en', theme: side ? 'dark' : 'light', sound: false, ambient: true },
    players,
    games: { [fixtureGameKeys[game]]: { last: players, history } },
  });
  const entry = store.games[fixtureGameKeys[game]];
  const first = progress ? 1 - side : side;
  const random = () => (first ? 0.75 : 0.25);
  let active;
  switch (game) {
    case 'dots-and-boxes':
      active = new Game(side ? 5 : 4, players);
      active.first = active.turn = first;
      if (progress) active.play('h', 0, 0);
      break;
    case 'tic-tac-toe':
      active = new TicTacToeGame(players, random);
      entry.session = { playerIds: players.map(({ id }) => id), wins: [3, 2], draws: 4 };
      if (progress) active.play(4);
      break;
    case 'hex':
      active = new HexGame(side ? 9 : 7, players, random);
      if (progress) active.play(24);
      break;
    case 'sprouts':
      active = new SproutsGame(side ? 3 : 2, players, random);
      if (progress) active.play(0, 1);
      break;
    case 'paper-soccer':
      active = soccer.createGame(first);
      if (progress) active = soccer.playMove(active, soccer.legalMoves(active)[0]);
      active.players = players;
      break;
    case 'rabbit-race':
      active = rabbit.createGame(first);
      if (progress) active = rabbit.roll(active, 5);
      active.players = players;
      break;
    case 'racetrack':
      active = race.createGame(first);
      if (progress) active = race.playMove(active, race.legalMoves(active)[0]);
      active.players = players;
      break;
    case 'four-in-a-row':
      active = { ...four.createGame(first), players };
      if (progress) active = four.playMove(active, 3);
      entry.session = { playerIds: players.map(({ id }) => id), wins: [3, 2], draws: 4 };
      break;
    case 'hangman':
      entry.proposer = phase === 'play' ? 1 - side : side;
      if (phase === 'play') {
        const matchPlayers = legacy ? players.map(({ id }) => ({ id, name: '' })) : players;
        active = new HangmanGame(secret, matchPlayers, entry.proposer);
        if (legacy) entry.last = matchPlayers;
      }
      break;
    case 'battleship':
      entry.players = players;
      entry.options = { size: 8, salvo: true, peek: false };
      entry.history = [{ date: null, winner: 1, players, size: 6, salvo: false }];
      active = sea.createGame(seaOptions);
      if (phase === 'battle' || side)
        active = sea.applyAction(active, sea.placeFleet(0, fleet)).state;
      if (phase === 'battle') {
        active = sea.applyAction(active, sea.placeFleet(1, fleet)).state;
        if (progress) {
          active = sea.applyAction(active, sea.fire(0, 35)).state;
          if (!side) active = sea.applyAction(active, sea.fire(1, 35)).state;
        }
      } else {
        entry.draft = { player: side, fleet, changed: false };
      }
      break;
  }
  entry.active = active;
  return { game, key: fixtureGameKeys[game], side, phase, progress, legacy, store };
}

export function makeRacetrackFinishFixture() {
  const fixture = makeFixture('racetrack', 0, 'play', false);
  const entry = fixture.store.games.racetrack;
  const { players } = entry.active;
  const turns = [
    [
      [1, 11],
      [2, 11],
    ],
    [
      [1, 9],
      [2, 9],
    ],
    [
      [1, 6],
      [2, 6],
    ],
    [
      [1, 4],
      [3, 4],
    ],
    [
      [2, 2],
      [5, 3],
    ],
    [
      [3, 1],
      [8, 3],
    ],
    [
      [5, 1],
      [11, 4],
    ],
    [
      [8, 2],
      [13, 6],
    ],
    [
      [11, 4],
      [14, 8],
    ],
    [
      [13, 7],
      [14, 11],
    ],
    [
      [14, 10],
      [13, 14],
    ],
    [
      [14, 14],
      [12, 17],
    ],
    [
      [13, 17],
      [12, 19],
    ],
    [
      [11, 19],
      [11, 20],
    ],
    [
      [8, 20],
      [9, 20],
    ],
    [
      [5, 20],
      [6, 20],
    ],
    [
      [3, 19],
      [4, 19],
    ],
    [
      [2, 17],
      [3, 17],
    ],
    [
      [1, 14],
      [2, 15],
    ],
  ];
  const next = [...turns.flat(), [1, 10]].reduce(race.playMove, entry.active);
  const finish = [2, 14];
  if (next?.done || !race.playMove(next, finish)?.done)
    throw new Error('Invalid race finish fixture');
  entry.active = { ...next, players };
  return { ...fixture, finish };
}
