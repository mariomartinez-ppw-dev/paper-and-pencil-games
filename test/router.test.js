import assert from 'node:assert/strict';
import test from 'node:test';

import { playerPath, routeFromHash } from '../src/router.js';

test('uses the welcome route when the hash is empty', () => {
  assert.deepEqual(routeFromHash(''), { name: 'welcome', path: '/welcome' });
});

test('recognizes static application routes', () => {
  assert.deepEqual(routeFromHash('#/setup/player-2'), {
    name: 'setup-player-2',
    path: '/setup/player-2',
  });
  assert.deepEqual(routeFromHash('#/game'), { name: 'game', path: '/game' });
});

test('round-trips encoded player identifiers', () => {
  const id = 'player/one + two';
  const path = playerPath(id);

  assert.equal(path, '/players/player%2Fone%20%2B%20two');
  assert.deepEqual(routeFromHash(`#${path}`), {
    name: 'player-details',
    path,
    playerId: id,
  });
});

test('marks unknown and malformed paths as not found', () => {
  assert.deepEqual(routeFromHash('#/missing'), { name: 'not-found', path: '/missing' });
  assert.deepEqual(routeFromHash('#/players/%E0%A4%A'), {
    name: 'not-found',
    path: '/players/%E0%A4%A',
  });
});
