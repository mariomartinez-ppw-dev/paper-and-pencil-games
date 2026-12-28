import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createGame as createRabbitRace,
  roll as rollRabbitDie,
} from '../src/games/rabbit-race/Game.js';

import {
  legacyStorageKey,
  hangmanPlayerStats,
  loadStore,
  rankedHangmanPlayers,
  rankedPlayers,
  rankedTicTacToePlayers,
  rankedHexPlayers,
  rankedSproutsPlayers,
  saveStore,
  storageKey,
  ticTacToePlayerStats,
  ticTacToeSessionForPlayers,
  hexPlayerStats,
  sproutsPlayerStats,
} from '../src/state/app-store.js';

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

test('preserves explicit Hangman preferences when migrating data with the master sound off', () => {
  const entries = new Map([
    [storageKey, JSON.stringify({ games: {}, settings: { sound: false, hangmanEffects: true } })],
  ]);
  const storage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };

  const store = loadStore(storage);
  assert.equal(store.settings.hangmanKeySound, false);
  assert.equal(store.settings.hangmanEffects, true);
  saveStore(store, storage);
  const saved = loadStore(storage).settings;
  assert.equal(saved.sound, false);
  assert.equal(saved.hangmanKeySound, false);
  assert.equal(saved.hangmanEffects, true);
});

test('starts a clean store with red and blue setup colors', () => {
  const store = loadStore({ getItem: () => null });

  assert.equal(store.version, 1);
  assert.equal(store.settings.skipPlayerSetup, false);
  assert.equal(store.settings.ambient, false);
  assert.equal(store.games.dotsAndBoxes.last[0].color, '#FF004D');
  assert.equal(store.games.dotsAndBoxes.last[1].color, '#29ADFF');
  assert.equal(store.games.ticTacToe.last[0].color, '#FF004D');
  assert.equal(store.games.ticTacToe.last[1].color, '#29ADFF');
  assert.deepEqual(store.games.ticTacToe.history, []);
  assert.equal(store.games.hex.last[0].color, '#FF004D');
  assert.equal(store.games.hex.last[1].color, '#29ADFF');
  assert.deepEqual(store.games.hex.history, []);
  assert.equal(store.games.sprouts.last[0].color, '#FF004D');
  assert.equal(store.games.sprouts.last[1].color, '#29ADFF');
  assert.deepEqual(store.games.sprouts.history, []);
  assert.equal(store.games.hangman.last[0].autoPlayer, 1);
  assert.equal(store.games.hangman.last[1].autoPlayer, 2);
  assert.deepEqual(store.games.hangman.history, []);
});

test('keeps Hangman statistics separate and ranks participating players', () => {
  const players = [
    { id: 'one', name: 'One' },
    { id: 'two', name: 'Two' },
    { id: 'three', name: 'Three' },
  ];
  const history = [
    { players: players.slice(0, 2), winnerId: 'two', wordLength: 4, errors: 1 },
    { players: players.slice(0, 2), winnerId: 'two', wordLength: 5, errors: 2 },
    { players: players.slice(0, 2), winnerId: 'one', wordLength: 3, errors: 0 },
  ];
  const store = { players, games: { hangman: { history } } };

  assert.deepEqual(hangmanPlayerStats(store, 'one'), { rows: history, wins: 1, losses: 2 });
  assert.deepEqual(
    rankedHangmanPlayers(store).map(({ player }) => player.id),
    ['two', 'one'],
  );
  assert.equal(
    history.some((entry) => Object.hasOwn(entry, 'word')),
    false,
  );
});

test('normalizes legacy unnamed Hangman players and missing history', () => {
  const storage = {
    getItem(key) {
      return key === storageKey
        ? JSON.stringify({
            games: {
              hangman: {
                last: [
                  { name: '', color: '#FF004D' },
                  { name: '', color: '#29ADFF' },
                ],
              },
            },
          })
        : null;
    },
  };

  const store = loadStore(storage);
  assert.deepEqual(store.games.hangman.history, []);
  assert.equal(store.games.hangman.last[0].autoPlayer, 1);
  assert.equal(store.games.hangman.last[1].autoPlayer, 2);
});

test('keeps Sprouts statistics separate and ranks participating players', () => {
  const players = [
    { id: 'one', name: 'One' },
    { id: 'two', name: 'Two' },
    { id: 'three', name: 'Three' },
  ];
  const history = [
    { players: players.slice(0, 2), winnerId: 'two', spotCount: 2 },
    { players: players.slice(0, 2), winnerId: 'two', spotCount: 3 },
    { players: players.slice(0, 2), winnerId: 'one', spotCount: 2 },
  ];
  const store = { players, games: { sprouts: { history } } };

  assert.deepEqual(sproutsPlayerStats(store, 'one'), { rows: history, wins: 1, losses: 2 });
  assert.deepEqual(
    rankedSproutsPlayers(store).map(({ player }) => player.id),
    ['two', 'one'],
  );
});

test('keeps Hex statistics by player identity and ranks participants', () => {
  const players = [
    { id: 'one', name: 'One' },
    { id: 'two', name: 'Two' },
    { id: 'three', name: 'Three' },
  ];
  const history = [
    { players: players.slice(0, 2), winnerId: 'two', size: 7 },
    { players: players.slice(0, 2), winnerId: 'one', size: 9 },
    { players: players.slice(0, 2), winnerId: 'two', size: 7 },
  ];
  const store = { players, games: { hex: { history } } };
  assert.deepEqual(hexPlayerStats(store, 'one'), { rows: history, wins: 1, losses: 2 });
  assert.deepEqual(
    rankedHexPlayers(store).map(({ player }) => player.id),
    ['two', 'one'],
  );
});

test('keeps Tic-Tac-Toe statistics separate and ranks participating players', () => {
  const players = [
    { id: 'one', name: 'One' },
    { id: 'two', name: 'Two' },
    { id: 'three', name: 'Three' },
  ];
  const store = {
    players,
    games: {
      ticTacToe: {
        history: [
          { players: players.slice(0, 2), winnerId: 'two' },
          { players: players.slice(0, 2), winnerId: null },
        ],
      },
    },
  };

  assert.deepEqual(ticTacToePlayerStats(store, 'one'), {
    rows: store.games.ticTacToe.history,
    wins: 0,
    losses: 1,
    draws: 1,
  });
  assert.deepEqual(
    rankedTicTacToePlayers(store).map(({ player }) => player.id),
    ['two', 'one'],
  );
});

test('keeps a Tic-Tac-Toe pair score aligned by player id and resets for a new pair', () => {
  const players = [{ id: 'one' }, { id: 'two' }];
  const previous = { playerIds: ['one', 'two'], wins: [4, 2], draws: 3 };

  assert.deepEqual(ticTacToeSessionForPlayers(previous, players.slice().reverse()), {
    playerIds: ['two', 'one'],
    wins: [2, 4],
    draws: 3,
  });
  assert.deepEqual(ticTacToeSessionForPlayers(previous, [{ id: 'one' }, { id: 'three' }]), {
    playerIds: ['one', 'three'],
    wins: [0, 0],
    draws: 0,
  });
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
  assert.equal(store.settings.skipPlayerSetup, false);
  assert.deepEqual(store.players[0], legacyPlayer);
  assert.equal(store.players[0].autoPlayer, undefined);
});

test('keeps the saved player setup preference', () => {
  const storage = {
    getItem(key) {
      return key === storageKey ? JSON.stringify({ settings: { skipPlayerSetup: true } }) : null;
    },
  };

  assert.equal(loadStore(storage).settings.skipPlayerSetup, true);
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

test('restores a Rabbit Race match with a missing legacy player color', () => {
  const active = {
    ...rollRabbitDie(createRabbitRace(), 4),
    players: [{ name: 'Ada' }, { name: 'Luis', color: '#008751' }],
  };
  const value = JSON.stringify({ games: { rabbitRace: { active } } });
  const store = loadStore({ getItem: (key) => (key === storageKey ? value : null) });
  assert.deepEqual(store.games.rabbitRace.active.players, [
    { name: 'Ada', color: '#17648b' },
    { name: 'Luis', color: '#008751' },
  ]);
  assert.equal(store.games.rabbitRace.active.remaining, 4);
});
