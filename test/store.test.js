import assert from 'node:assert/strict';
import test from 'node:test';

import { loadStore, rankedPlayers } from '../src/state/store.js';

function game(first, second, firstScore, secondScore) {
  return {
    players: [first, second],
    scores: [firstScore, secondScore],
    n: 4,
    date: '2026-01-01T00:00:00.000Z',
  };
}

test('ranks players by wins before win rate and captured boxes', () => {
  const players = [
    { id: 'one', name: 'Player 1' },
    { id: 'two', name: 'Player 2' },
    { id: 'amanda', name: 'Amanda' },
    { id: 'abigail', name: 'Abigail' },
  ];
  const store = {
    players,
    history: [
      game(players[0], players[1], 9, 7),
      game(players[1], players[0], 8, 8),
      game(players[3], players[2], 10, 6),
      game(players[3], players[0], 9, 7),
      game(players[3], players[1], 8, 8),
      game(players[3], players[2], 11, 5),
    ],
  };

  assert.deepEqual(
    rankedPlayers(store).map(({ player }) => player.name),
    ['Abigail', 'Player 1', 'Player 2', 'Amanda'],
  );
});

test('adds automatic language settings without reclassifying legacy player names', () => {
  const legacyPlayer = { id: 'legacy', name: 'Player 1' };
  const storage = {
    getItem() {
      return JSON.stringify({
        players: [legacyPlayer],
        settings: { theme: 'dark' },
      });
    },
  };

  const store = loadStore(storage);

  assert.equal(store.settings.language, 'auto');
  assert.equal(store.settings.theme, 'dark');
  assert.deepEqual(store.players[0], legacyPlayer);
  assert.equal(store.players[0].autoPlayer, undefined);
});
