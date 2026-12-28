import assert from 'node:assert/strict';
import test from 'node:test';

import DotsAndBoxes, { hydrateGame } from '../src/game/Game.js';
import { createGame as createBattleshipGame } from '../src/games/battleship/Game.js';
import { renderBattleshipPlayers } from '../src/games/battleship/menu-view.js';
import { renderGame } from '../src/game/view.js';
import HangmanGame from '../src/games/hangman/Game.js';
import HexGame from '../src/games/hex/Game.js';
import SproutsGame from '../src/games/sprouts/Game.js';
import { renderRabbitPlayerDetails } from '../src/games/rabbit-race/scores.js';
import TicTacToeGame, { hydrateTicTacToeGame } from '../src/games/tic-tac-toe/Game.js';
import { renderTicTacToeGame } from '../src/games/tic-tac-toe/view.js';
import { loadStore, storageKey, ticTacToeSessionForPlayers } from '../src/state/app-store.js';
import { registerPlayers } from '../src/state/player-setup.js';
import {
  exportStore,
  importBackupKey,
  parseImport,
  replaceStore,
} from '../src/state/data-transfer.js';

const freshStore = () => loadStore({ getItem: () => null });

function exampleStore() {
  const store = freshStore();
  const players = [
    { id: 'one', name: 'Ana', color: '#FF004D' },
    { id: 'two', name: 'María', color: '#29ADFF' },
  ];
  store.players = players;
  Object.assign(store.settings, {
    sound: false,
    hexMoveSound: false,
    hangmanEffects: true,
    ambient: true,
  });
  const dots = new DotsAndBoxes(4, players);
  dots.play('h', 0, 0);
  const hex = new HexGame(9, players);
  hex.play(0);
  hex.decideSwap('swap');
  const sprouts = new SproutsGame(3, players);
  const ticTacToe = new TicTacToeGame(players);
  ticTacToe.play(0);
  const hangman = new HangmanGame('LÁPIZ', players);
  hangman.guess('A');
  store.games.dotsAndBoxes.active = dots;
  store.games.hex.active = hex;
  store.games.sprouts.active = sprouts;
  store.games.ticTacToe.active = ticTacToe;
  store.games.ticTacToe.session = ticTacToeSessionForPlayers(null, players);
  store.games.hangman.active = hangman;
  store.games.hex.draft = players;
  for (const letter of 'LPIZ') hangman.guess(letter);
  store.games.hangman.completed = hangman;
  delete store.games.hangman.active;
  store.games.hangman.history = [
    {
      date: '2026-01-01T00:00:00.000Z',
      players,
      winnerId: 'two',
      proposerId: 'one',
      errors: 0,
      wordLength: 5,
    },
  ];
  return store;
}

test('round trips preferences, profiles, game state, history and drafts through storage', () => {
  const previous = freshStore();
  const source = exportStore(exampleStore());
  const incoming = parseImport(source);
  assert.ok(incoming);
  const entries = new Map([[storageKey, JSON.stringify(previous)]]);
  const storage = {
    getItem: (key) => entries.get(key),
    setItem: (key, value) => entries.set(key, value),
  };
  replaceStore(previous, incoming, storage);
  assert.deepEqual(JSON.parse(entries.get(importBackupKey)), JSON.parse(exportStore(previous)));
  assert.deepEqual(JSON.parse(exportStore(loadStore(storage))), JSON.parse(source));
});

test('round trips name-only games and keeps legacy Sea Battle scores under their original IDs', () => {
  const store = freshStore();
  const hexPlayers = registerPlayers(
    store.players,
    [
      { name: 'Ana', color: '#008751' },
      { name: 'Ben', color: '#FFA300' },
    ],
    { color: true },
  );
  store.games.hex.last = hexPlayers;
  const nameOnly = [{ name: 'Ana' }, { name: 'Clara' }];
  const players = registerPlayers(store.players, nameOnly, { color: false });
  assert.equal(players[0].id, hexPlayers[0].id);
  assert.equal(players[1].color, undefined);
  assert.equal(store.players[0].color, '#008751');

  store.games.hangman.last = players;
  store.games.hangman.active = new HangmanGame('LÁPIZ', players);
  const legacyMatch = { date: null, winner: 1, size: 8, salvo: false };
  Object.assign(store.games.battleship, {
    active: createBattleshipGame(),
    last: players,
    players,
    playerDraft: nameOnly,
    history: [legacyMatch, { ...legacyMatch, winner: 0, players }],
  });
  const restored = parseImport(exportStore(store));
  assert.deepEqual(restored.games.battleship, store.games.battleship);
  assert.deepEqual(restored.games.hangman.active.players, players);
  assert.equal(restored.players[0].color, '#008751');
  assert.match(renderBattleshipPlayers(restored.games.battleship.history), /player-2">Player 2/);
  assert.match(renderBattleshipPlayers(restored.games.battleship.history), /">Ana<br>/);
});

test('imports prior export formats and preserves explicit preferences', () => {
  const store = exampleStore();
  delete store.games.hangman;
  delete store.settings.hangmanKeySound;
  const imported = parseImport(JSON.stringify(store));
  assert.equal(imported.settings.hangmanKeySound, false);
  assert.equal(imported.settings.hangmanEffects, true);
  assert.deepEqual(imported.games.hangman.history, []);

  const legacy = { settings: store.settings, players: store.players, ...store.games.dotsAndBoxes };
  assert.deepEqual(
    parseImport(JSON.stringify(legacy)).games.dotsAndBoxes.active,
    JSON.parse(JSON.stringify(legacy.active)),
  );
});

test('preserves prior audio preferences when importing version 2', () => {
  const previous = exampleStore();
  previous.version = 2;
  for (const game of ['dots', 'ticTacToe', 'hex', 'sprouts']) {
    delete previous.settings[`${game}MoveSound`];
  }
  const restored = parseImport(JSON.stringify(previous));
  assert.equal(restored.settings.sound, false);
  assert.equal(restored.settings.ambient, true);
  assert.equal(restored.settings.hangmanEffects, true);
  assert.equal(restored.settings.hexMoveSound, true);

  const invalid = JSON.parse(exportStore(exampleStore()));
  invalid.settings.hexMoveSound = 'off';
  assert.equal(parseImport(JSON.stringify(invalid)), null);
});

test('applies the default sound setting to older files that omit it', () => {
  const store = exampleStore();
  delete store.settings.sound;
  const legacy = { settings: store.settings, players: store.players, ...store.games.dotsAndBoxes };

  for (const data of [store, legacy]) {
    const imported = parseImport(JSON.stringify(data));
    assert.equal(imported.settings.sound, freshStore().settings.sound);
    assert.equal(imported.settings.ambient, true);
  }
  assert.equal(parseImport(exportStore(store)), null);
  store.settings.sound = 'off';
  assert.equal(parseImport(JSON.stringify(store)), null);
});

test('requires a Tic-Tac-Toe session to resume a saved game or open its result', () => {
  const store = exampleStore();
  const ticTacToe = store.games.ticTacToe;
  const session = ticTacToe.session;
  const active = ticTacToe.active;

  delete ticTacToe.session;
  assert.equal(parseImport(exportStore(store)), null);

  ticTacToe.session = session;
  const importedActive = parseImport(exportStore(store)).games.ticTacToe;
  const resumed = hydrateTicTacToeGame(importedActive.active);
  assert.match(renderTicTacToeGame(resumed, importedActive.session), /data-cell="1"/);
  assert.ok(resumed.play(1));

  for (const cell of [3, 1, 4, 2]) active.play(cell);
  ticTacToe.completed = active;
  delete ticTacToe.active;
  const importedCompleted = parseImport(exportStore(store)).games.ticTacToe;
  assert.match(
    renderTicTacToeGame(
      hydrateTicTacToeGame(importedCompleted.completed),
      importedCompleted.session,
      true,
    ),
    /id="game-result"/,
  );
  delete ticTacToe.session;
  assert.equal(parseImport(exportStore(store)), null);
});

test('removes replay flags before storing an imported game that can be resumed', () => {
  const store = exampleStore();
  store.games.dotsAndBoxes.active.replaying = true;
  store.games.hangman.completed.replaying = true;
  const incoming = parseImport(exportStore(store));
  const entries = new Map();
  const storage = {
    getItem: (key) => entries.get(key),
    setItem: (key, value) => entries.set(key, value),
  };
  replaceStore(freshStore(), incoming, storage);
  const restored = loadStore(storage);
  assert.equal(restored.games.hangman.completed.replaying, undefined);
  const resumed = hydrateGame(restored.games.dotsAndBoxes.active);
  assert.equal(resumed.replaying, undefined);
  const html = renderGame(resumed, restored.settings);
  assert.match(html, /data-edge="h-0-1"/);
  assert.match(html, /data-action="open-game-options"/);
  assert.ok(resumed.play('h', 0, 1));
});

test('rejects malformed, incomplete or unsupported files', () => {
  assert.equal(parseImport('not JSON'), null);
  assert.equal(parseImport('{}'), null);
  const source = exportStore(exampleStore());
  for (const corrupt of [
    (data) => {
      data.version = 4;
    },
    (data) => {
      delete data.settings.ambient;
    },
    (data) => {
      delete data.games.hex;
    },
    (data) => {
      delete data.games.hex.active.board;
    },
    (data) => {
      data.games.dotsAndBoxes.active.players[0].color = 'red; position: fixed';
    },
    (data) => {
      data.games.hangman.history[0].winnerId = 'missing';
    },
  ]) {
    const data = JSON.parse(source);
    corrupt(data);
    assert.equal(parseImport(JSON.stringify(data)), null);
  }
});

test('keeps existing data if writing the backup or replacement fails', () => {
  const previous = freshStore();
  for (const failingKey of [importBackupKey, storageKey]) {
    const original = JSON.stringify(previous);
    const entries = new Map([[storageKey, original]]);
    const storage = {
      setItem(key, value) {
        if (key === failingKey) throw new Error('Storage full');
        entries.set(key, value);
      },
    };
    assert.throws(() => replaceStore(previous, exampleStore(), storage), /Storage full/);
    assert.equal(entries.get(storageKey), original);
  }
});

test('validates Rabbit Race history and renders saved scores safely', () => {
  const store = freshStore();
  const players = [
    { id: 'one', name: 'Ana', color: '#FF004D' },
    { id: 'two', name: 'Luis & Co.', color: '#29ADFF' },
  ];
  store.players = players;
  const match = { date: '2026-01-01T00:00:00.000Z', players, winnerId: null };
  const { rabbitRace } = store.games;
  const hard = { ...match, difficulty: 'hard' };
  rabbitRace.history = [match, hard];
  const imported = parseImport(exportStore(store));
  assert.deepEqual(imported?.games.rabbitRace.history, [match, hard]);
  const html = renderRabbitPlayerDetails(imported, 'one');
  assert.match(html, /Luis &amp; Co\./);
  assert.match(html, /Hard/);

  const unknownDifficulty = { ...match, difficulty: '<unknown-difficulty>' };
  const duplicatePlayers = { ...match, players: [players[0], players[0]] };
  for (const invalid of [unknownDifficulty, duplicatePlayers]) {
    rabbitRace.history = [invalid];
    assert.equal(parseImport(exportStore(store)), null);
  }

  rabbitRace.history = [unknownDifficulty, duplicatePlayers];
  const existingScores = renderRabbitPlayerDetails(store, 'one');
  assert.doesNotMatch(existingScores, /unknown-difficulty/);
  assert.equal((existingScores.match(/<article>/g) ?? []).length, 1);
});
