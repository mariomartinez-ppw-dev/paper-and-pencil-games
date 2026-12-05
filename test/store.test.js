import assert from 'node:assert/strict';
import test from 'node:test';

import { legacyStorageKey, loadStore, rankedPlayers, storageKey } from '../src/state/app-store.js';

function legacyStorage(value) {
  return {
    getItem(key) {
      return key === legacyStorageKey ? JSON.stringify(value) : null;
    },
  };
}

function game(first, second, firstScore, secondScore) {
  return {
    players: [first, second],
    scores: [firstScore, secondScore],
    n: 4,
    date: '2026-01-01T00:00:00.000Z',
  };
}

test('starts a clean store with red and blue setup colors', () => {
  const store = loadStore({ getItem: () => null });

  assert.equal(store.version, 1);
  assert.equal(store.games.dotsAndBoxes.last[0].color, '#FF004D');
  assert.equal(store.games.dotsAndBoxes.last[1].color, '#29ADFF');
  assert.deepEqual(store.games.ticTacToe, {});
});

test('ranks players by wins before win rate and captured boxes', () => {
  const players = [
    { id: 'one', name: 'Player 1' },
    { id: 'two', name: 'Player 2' },
    { id: 'amanda', name: 'Amanda' },
    { id: 'abigail', name: 'Abigail' },
  ];
  const store = {
    players,
    games: {
      dotsAndBoxes: {
        history: [
          game(players[0], players[1], 9, 7),
          game(players[1], players[0], 8, 8),
          game(players[3], players[2], 10, 6),
          game(players[3], players[0], 9, 7),
          game(players[3], players[1], 8, 8),
          game(players[3], players[2], 11, 5),
        ],
      },
    },
  };

  assert.deepEqual(
    rankedPlayers(store).map(({ player }) => player.name),
    ['Abigail', 'Player 1', 'Player 2', 'Amanda'],
  );
});

test('adds automatic language settings without reclassifying legacy player names', () => {
  const legacyPlayer = { id: 'legacy', name: 'Player 1' };
  const storage = legacyStorage({
    players: [legacyPlayer],
    settings: { theme: 'dark' },
  });

  const store = loadStore(storage);

  assert.equal(store.settings.language, 'auto');
  assert.equal(store.settings.theme, 'dark');
  assert.deepEqual(store.players[0], legacyPlayer);
  assert.equal(store.players[0].autoPlayer, undefined);
});

test('infers legacy player colors from the last setup before history', () => {
  const storage = legacyStorage({
    players: [
      { id: 'last-player', name: 'Last' },
      { id: 'history-player', name: 'History' },
    ],
    last: [
      { id: 'last-player', name: 'Last', color: '#ff004d' },
      { id: 'other', name: 'Other', color: '#29adff' },
    ],
    history: [
      {
        players: [
          { id: 'last-player', name: 'Last', color: '#00e436' },
          { id: 'history-player', name: 'History', color: '#7e2553' },
        ],
        scores: [4, 5],
      },
    ],
  });

  const store = loadStore(storage);

  assert.equal(store.players[0].color, '#FF004D');
  assert.equal(store.players[1].color, '#7E2553');
});

test('keeps valid saved preferences and ignores invalid legacy colors', () => {
  const storage = legacyStorage({
    players: [
      { id: 'saved', name: 'Saved', color: '#29adff' },
      { id: 'invalid', name: 'Invalid', color: 'transparent' },
    ],
  });

  const store = loadStore(storage);

  assert.equal(store.players[0].color, '#29ADFF');
  assert.equal(store.players[1].color, undefined);
});

test('migrates legacy game data once and leaves the legacy key untouched', () => {
  const writes = [];
  const legacy = {
    active: { n: 4, players: [], edges: {} },
    history: [{ players: [], scores: [9, 7], n: 4 }],
    settings: { ambient: false },
    players: [{ id: 'one', name: 'One', color: '#ff004d' }],
  };
  const storage = {
    getItem(key) {
      return key === legacyStorageKey ? JSON.stringify(legacy) : null;
    },
    setItem(key, value) {
      writes.push([key, JSON.parse(value)]);
    },
  };

  const store = loadStore(storage);

  assert.equal(store.games.dotsAndBoxes.active.n, 4);
  assert.equal(store.games.dotsAndBoxes.history.length, 1);
  assert.equal(store.settings.ambient, false);
  assert.equal(writes.length, 1);
  assert.equal(writes[0][0], storageKey);
  assert.equal(writes[0][1].version, 1);
});

test('prefers the current store when both storage keys exist', () => {
  const storage = {
    getItem(key) {
      if (key === storageKey) {
        return JSON.stringify({
          version: 1,
          settings: { theme: 'dark' },
          games: { dotsAndBoxes: { history: [] }, ticTacToe: {} },
        });
      }
      return JSON.stringify({ settings: { theme: 'light' } });
    },
  };

  assert.equal(loadStore(storage).settings.theme, 'dark');
});
