import assert from 'node:assert/strict';
import test from 'node:test';

import { playerPath, routeFromHash } from '../src/router.js';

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

test('marks unknown and malformed paths as not found', () => {
  assert.deepEqual(routeFromHash('#/missing'), { name: 'not-found', path: '/missing' });
  assert.deepEqual(routeFromHash('#/games/dots-and-boxes/players/%E0%A4%A'), {
    name: 'not-found',
    path: '/games/dots-and-boxes/players/%E0%A4%A',
  });
});

test('redirects legacy and unavailable game routes', () => {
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
    name: 'redirect',
    path: '/games/tic-tac-toe',
    to: '/games',
  });
});
