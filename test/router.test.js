import assert from 'node:assert/strict';
import test from 'node:test';

import {
  hexPlayerPath,
  hangmanPlayerPath,
  playerPath,
  routeFromHash,
  sproutsPlayerPath,
  ticTacToePlayerPath,
} from '../src/router.js';

test('uses the welcome route when the hash is empty', () => {
  assert.deepEqual(routeFromHash(''), { name: 'welcome', path: '/welcome' });
});

test('recognizes static application routes', () => {
  assert.deepEqual(routeFromHash('#/games'), {
    name: 'catalog',
    path: '/games',
  });
  assert.deepEqual(routeFromHash('#/games/dots-and-boxes/setup/player-2'), {
    name: 'setup-player-2',
    path: '/games/dots-and-boxes/setup/player-2',
  });
  assert.deepEqual(routeFromHash('#/games/dots-and-boxes/play'), {
    name: 'game',
    path: '/games/dots-and-boxes/play',
  });
  assert.deepEqual(routeFromHash('#/games/tic-tac-toe/play'), {
    name: 'tic-tac-toe-game',
    path: '/games/tic-tac-toe/play',
  });
  assert.deepEqual(routeFromHash('#/games/hex/setup/board'), {
    name: 'hex-setup-board',
    path: '/games/hex/setup/board',
  });
  assert.deepEqual(routeFromHash('#/games/hex/play'), {
    name: 'hex-game',
    path: '/games/hex/play',
  });
  assert.deepEqual(routeFromHash('#/games/sprouts/setup/spots'), {
    name: 'sprouts-setup-spots',
    path: '/games/sprouts/setup/spots',
  });
  assert.deepEqual(routeFromHash('#/games/sprouts/play'), {
    name: 'sprouts-game',
    path: '/games/sprouts/play',
  });
  assert.deepEqual(routeFromHash('#/games/sprouts/game-over'), {
    name: 'sprouts-game-over',
    path: '/games/sprouts/game-over',
  });
  assert.deepEqual(routeFromHash('#/games/hangman/play'), {
    name: 'hangman-game',
    path: '/games/hangman/play',
  });
  assert.deepEqual(routeFromHash('#/games/hangman/setup/player-2'), {
    name: 'hangman-setup-player-2',
    path: '/games/hangman/setup/player-2',
  });
});

test('round-trips Hangman player identifiers', () => {
  const id = 'hangman/player';
  const path = hangmanPlayerPath(id);
  assert.equal(path, '/games/hangman/players/hangman%2Fplayer');
  assert.deepEqual(routeFromHash(`#${path}`), {
    name: 'hangman-player-details',
    path,
    playerId: id,
  });
});

test('round-trips Sprouts player identifiers', () => {
  const id = 'sprouts/player';
  const path = sproutsPlayerPath(id);
  assert.equal(path, '/games/sprouts/players/sprouts%2Fplayer');
  assert.deepEqual(routeFromHash(`#${path}`), {
    name: 'sprouts-player-details',
    path,
    playerId: id,
  });
});

test('round-trips Hex player identifiers', () => {
  const id = 'hex/player';
  const path = hexPlayerPath(id);
  assert.equal(path, '/games/hex/players/hex%2Fplayer');
  assert.deepEqual(routeFromHash(`#${path}`), {
    name: 'hex-player-details',
    path,
    playerId: id,
  });
});

test('round-trips Tic-Tac-Toe player identifiers', () => {
  const id = 'tic/player';
  const path = ticTacToePlayerPath(id);

  assert.equal(path, '/games/tic-tac-toe/players/tic%2Fplayer');
  assert.deepEqual(routeFromHash(`#${path}`), {
    name: 'tic-tac-toe-player-details',
    path,
    playerId: id,
  });
});

test('round-trips encoded player identifiers', () => {
  const id = 'player/one + two';
  const path = playerPath(id);

  assert.equal(path, '/games/dots-and-boxes/players/player%2Fone%20%2B%20two');
  assert.deepEqual(routeFromHash(`#${path}`), {
    name: 'player-details',
    path,
    playerId: id,
  });
});

test('routes Battleship results separately from play', () => {
  assert.deepEqual(routeFromHash('#/games/battleship/game-over'), {
    name: 'battleship-game-over',
    path: '/games/battleship/game-over',
  });
  assert.equal(routeFromHash('#/games/battleship/play').name, 'battleship-placement');
});

test('marks unknown and malformed paths as not found', () => {
  assert.deepEqual(routeFromHash('#/missing'), { name: 'not-found', path: '/missing' });
  assert.deepEqual(routeFromHash('#/games/dots-and-boxes/players/%E0%A4%A'), {
    name: 'not-found',
    path: '/games/dots-and-boxes/players/%E0%A4%A',
  });
});

test('redirects legacy game routes', () => {
  assert.deepEqual(routeFromHash('#/menu'), {
    name: 'redirect',
    path: '/menu',
    to: '/games/dots-and-boxes',
  });
  assert.deepEqual(routeFromHash('#/game'), {
    name: 'redirect',
    path: '/game',
    to: '/games/dots-and-boxes/play',
  });
  assert.deepEqual(routeFromHash('#/games/tic-tac-toe'), {
    name: 'tic-tac-toe-menu',
    path: '/games/tic-tac-toe',
  });
});
