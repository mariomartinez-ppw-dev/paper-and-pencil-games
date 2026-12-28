import { hydrateGame } from '../game/Game.js';
import {
  restoreGame as restoreBattleshipGame,
  validOptions as validBattleshipOptions,
} from '../games/battleship/Game.js';
import { restorePlacementDraft } from '../games/battleship/placement.js';
import { restoreGame as restoreFourInARow } from '../games/four-in-a-row/Game.js';
import { hangmanErrorLimit, hydrateHangmanGame } from '../games/hangman/Game.js';
import { hexSizes, hydrateHexGame } from '../games/hex/Game.js';
import { restoreGame as restorePaperSoccerGame } from '../games/paper-soccer/Game.js';
import { restoreGame as restoreRacetrackGame } from '../games/racetrack/Game.js';
import { validDifficulty } from '../games/rabbit-race/difficulty.js';
import { restoreGame as restoreRabbitRaceGame } from '../games/rabbit-race/Game.js';
import { hydrateSproutsGame } from '../games/sprouts/Game.js';
import { sproutsSpotCounts } from '../games/sprouts/geometry.js';
import { hydrateTicTacToeGame } from '../games/tic-tac-toe/Game.js';
import {
  legacyToCurrent,
  normalizeStore,
  paperStyles,
  storageKey,
  validBattleshipHistoryEntry,
  validBattleshipPlayers,
} from './app-store.js';

const exportVersion = 3;

const moveSoundSettings = [
  'dotsMoveSound',
  'ticTacToeMoveSound',
  'hexMoveSound',
  'sproutsMoveSound',
];
export const importBackupKey = 'paper-pencil-games-import-backup';

const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const boolean = (value) => typeof value === 'boolean';
const count = (value) => Number.isSafeInteger(value) && value >= 0;
const id = (value) => typeof value === 'string' && value.length > 0;
const date = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const side = (value) => value === 0 || value === 1;
const winner = (value) => value === null || side(value);
const pair = (value, check) => Array.isArray(value) && value.length === 2 && value.every(check);
const optional = (value, check) => value === undefined || check(value);
const color = (value) => typeof value === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);

function player(value) {
  return (
    record(value) &&
    typeof value.name === 'string' &&
    optional(value.id, id) &&
    optional(value.autoPlayer, (index) => index === 1 || index === 2) &&
    optional(value.color, color)
  );
}

const gamePlayer = (value) => player(value) && color(value.color);
const profile = (value) => player(value) && id(value.id);
const registeredColorPlayers = (players) =>
  pair(players, (value) => gamePlayer(value) && id(value.id)) && players[0].id !== players[1].id;
const playerCheckFor = (game) => (game === 'hangman' ? player : gamePlayer);

const settingsChecks = {
  language: (value) => ['auto', 'en', 'es'].includes(value),
  theme: (value) => ['system', 'light', 'dark'].includes(value),
  paper: (value) => paperStyles.includes(value),
  skipPlayerSetup: boolean,
  sound: boolean,
  hangmanKeySound: boolean,
  hangmanEffects: boolean,
  ambient: boolean,
  vibration: boolean,
};

function board(value, length) {
  return Array.isArray(value) && value.length === length && value.every(winner);
}

function validDots(value) {
  if (![4, 5].includes(value.n)) return false;
  const validMarks = (marks, validKey) =>
    record(marks) && Object.entries(marks).every(([key, owner]) => validKey(key) && side(owner));
  const edge = (key) => {
    const match = /^([hv])-([0-4])-([0-4])$/.exec(key);
    if (!match) return false;
    const [, direction, row, column] = match;
    return (
      +row < value.n - Number(direction === 'v') && +column < value.n - Number(direction === 'h')
    );
  };
  const box = (key) => {
    const match = /^([0-3])-([0-3])$/.exec(key);
    return match && +match[1] < value.n - 1 && +match[2] < value.n - 1;
  };
  return (
    side(value.first) &&
    count(value.streak) &&
    pair(value.scores, count) &&
    validMarks(value.edges, edge) &&
    validMarks(value.boxes, box)
  );
}

function validTicTacToe(value) {
  return (
    board(value.board, 9) &&
    side(value.xPlayer) &&
    winner(value.winner) &&
    (value.winningLine === null ||
      (Array.isArray(value.winningLine) &&
        value.winningLine.length === 3 &&
        value.winningLine.every((cell) => count(cell) && cell < 9)))
  );
}

function validHex(value) {
  const cell = (index) => count(index) && index < value.board.length;
  return (
    hexSizes.includes(value.size) &&
    board(value.board, value.size ** 2) &&
    side(value.first) &&
    winner(value.winner) &&
    optional(
      value.sides,
      (sides) =>
        pair(sides, (side) => ['horizontal', 'vertical'].includes(side)) && sides[0] !== sides[1],
    ) &&
    optional(
      value.swap,
      (swap) =>
        record(swap) &&
        boolean(swap.available) &&
        boolean(swap.decided) &&
        [null, 'swap', 'keep'].includes(swap.decision),
    ) &&
    value.firstMove !== undefined &&
    (value.firstMove === null || cell(value.firstMove)) &&
    (value.lastMove === null || cell(value.lastMove)) &&
    optional(value.winningPath, (path) => Array.isArray(path) && path.every(cell))
  );
}

function validSprouts(value) {
  const spot = (point) =>
    record(point) && count(point.id) && Number.isFinite(point.x) && Number.isFinite(point.y);
  return (
    sproutsSpotCounts.includes(value.spotCount) &&
    side(value.first) &&
    winner(value.winner) &&
    Array.isArray(value.spots) &&
    value.spots.every(spot) &&
    optional(
      value.initialSpots,
      (spots) => Array.isArray(spots) && spots.length === value.spotCount && spots.every(spot),
    ) &&
    Array.isArray(value.curves) &&
    value.curves.every(
      (curve) =>
        record(curve) &&
        count(curve.id) &&
        side(curve.player) &&
        [curve.startId, curve.endId, curve.newSpotId].every((id) =>
          value.spots.some((spot) => spot.id === id),
        ),
    ) &&
    (value.lastMove === null || count(value.lastMove))
  );
}

function validHangman(value) {
  return (
    typeof value.word === 'string' &&
    /^[A-ZÑÁÉÍÓÚÜ]{3,12}$/u.test(value.word) &&
    side(value.proposer) &&
    value.guesser === 1 - value.proposer &&
    value.turn === value.guesser &&
    winner(value.winner) &&
    count(value.errors) &&
    value.errors <= hangmanErrorLimit(value) &&
    optional(value.maxErrors, (limit) => limit === 6 || limit === 8) &&
    Array.isArray(value.guessed) &&
    value.guessed.every((letter) => typeof letter === 'string' && /^[A-ZÑ]$/u.test(letter))
  );
}

const models = {
  dotsAndBoxes: [validDots, hydrateGame],
  ticTacToe: [validTicTacToe, hydrateTicTacToeGame],
  hex: [validHex, hydrateHexGame],
  sprouts: [validSprouts, hydrateSproutsGame],
  hangman: [validHangman, hydrateHangmanGame],
};

function savedGame(value, done, name) {
  if (value == null) return true;
  if (name === 'rabbitRace') {
    return (
      record(value) &&
      pair(value.players, gamePlayer) &&
      restoreRabbitRaceGame(value)?.done === done
    );
  }
  if (name === 'fourInARow') {
    return (
      record(value) &&
      registeredColorPlayers(value.players) &&
      restoreFourInARow(value)?.done === done
    );
  }
  if (name === 'paperSoccer' || name === 'racetrack') {
    const restore = name === 'racetrack' ? restoreRacetrackGame : restorePaperSoccerGame;
    return record(value) && registeredColorPlayers(value.players) && restore(value)?.done === done;
  }
  const [validate, hydrate] = models[name];
  if (
    !record(value) ||
    !pair(value.players, playerCheckFor(name)) ||
    value.done !== done ||
    !side(value.turn) ||
    !validate(value)
  ) {
    return false;
  }
  const game = hydrate(value);
  if (!game) return false;
  for (
    let prototype = Object.getPrototypeOf(game);
    prototype;
    prototype = Object.getPrototypeOf(prototype)
  ) {
    if (Object.keys(value).some((key) => Object.hasOwn(prototype, key))) return false;
  }
  return (
    optional(value.moves, (moves) => moves === null || Array.isArray(game.moves)) &&
    optional(value.date, date)
  );
}

function historyEntry(entry, name) {
  if (!record(entry) || !date(entry.date) || !pair(entry.players, playerCheckFor(name)))
    return false;
  if (name === 'dotsAndBoxes') return [4, 5].includes(entry.n) && pair(entry.scores, count);
  const hasPlayer = (idValue) =>
    id(idValue) && entry.players.some((player) => player.id === idValue);
  if (name === 'ticTacToe') {
    return (entry.winnerId === null || hasPlayer(entry.winnerId)) && hasPlayer(entry.xPlayerId);
  }
  if (name === 'rabbitRace') {
    return (
      registeredColorPlayers(entry.players) &&
      optional(entry.difficulty, validDifficulty) &&
      (entry.winnerId === null || hasPlayer(entry.winnerId))
    );
  }
  if (name === 'racetrack' || name === 'fourInARow') {
    return (
      registeredColorPlayers(entry.players) &&
      (entry.winnerId === null || hasPlayer(entry.winnerId))
    );
  }
  if (!hasPlayer(entry.winnerId)) return false;
  if (name === 'hex') return hexSizes.includes(entry.size);
  if (name === 'paperSoccer') {
    return registeredColorPlayers(entry.players) && ['goal', 'blocked'].includes(entry.reason);
  }
  if (name === 'sprouts') return sproutsSpotCounts.includes(entry.spotCount) && count(entry.moves);
  return (
    hasPlayer(entry.proposerId) &&
    count(entry.errors) &&
    count(entry.wordLength) &&
    entry.wordLength >= 3 &&
    entry.wordLength <= 12
  );
}

function validSession(session) {
  return (
    record(session) &&
    pair(session.playerIds, id) &&
    pair(session.wins, count) &&
    count(session.draws)
  );
}

function gameSection(game, name) {
  return (
    record(game) &&
    Array.isArray(game.history) &&
    game.history.every((entry) => historyEntry(entry, name)) &&
    pair(game.last, playerCheckFor(name)) &&
    optional(game.draft, (draft) => draft === null || pair(draft, playerCheckFor(name))) &&
    savedGame(game.active, false, name) &&
    savedGame(game.completed, true, name) &&
    (name !== 'hangman' || optional(game.proposer, side)) &&
    (!['ticTacToe', 'fourInARow'].includes(name) ||
      (game.active || game.completed
        ? validSession(game.session)
        : optional(game.session, validSession)))
  );
}

function normalizeImportedStore(value) {
  const store = normalizeStore(value);
  for (const game of Object.values(store.games)) {
    if (game.active) delete game.active.replaying;
    if (game.completed) delete game.completed.replaying;
  }
  return store;
}

export function exportStore(store) {
  return JSON.stringify({ ...store, version: exportVersion }, null, 2);
}

export function parseImport(source) {
  try {
    const value = JSON.parse(source, (key, entry) => {
      if (key === '__proto__') throw new Error('Invalid property');
      return entry;
    });
    if (!record(value)) return null;
    const versioned = value.version === 2 || value.version === exportVersion;
    if (!versioned && value.version !== undefined && value.version !== 1) return null;
    if (
      !record(value.settings) ||
      !Object.entries(settingsChecks).every(([key, check]) =>
        versioned ? check(value.settings[key]) : optional(value.settings[key], check),
      ) ||
      !optional(value.settings.battleshipMoveSound, boolean) ||
      !optional(value.settings.paperSoccerMoveSound, boolean) ||
      !optional(value.settings.rabbitRaceMoveSound, boolean) ||
      !optional(value.settings.racetrackMoveSound, boolean) ||
      !optional(value.settings.fourInARowMoveSound, boolean) ||
      !moveSoundSettings.every((key) =>
        value.version === exportVersion
          ? boolean(value.settings[key])
          : optional(value.settings[key], boolean),
      ) ||
      !Array.isArray(value.players) ||
      !value.players.every(profile) ||
      new Set(value.players.map(({ id }) => id)).size !== value.players.length
    ) {
      return null;
    }

    if (!versioned && value.games === undefined) {
      return gameSection(value, 'dotsAndBoxes')
        ? normalizeImportedStore(legacyToCurrent(value))
        : null;
    }
    if (
      !record(value.games) ||
      !gameSection(value.games.dotsAndBoxes, 'dotsAndBoxes') ||
      !Object.keys(value.games).every(
        (name) =>
          ['battleship', 'paperSoccer', 'racetrack', 'fourInARow', 'rabbitRace'].includes(name) ||
          Object.hasOwn(models, name),
      ) ||
      !optional(
        value.games.battleship,
        (game) =>
          record(game) &&
          (game.active === null || Boolean(restoreBattleshipGame(game.active))) &&
          optional(game.options, validBattleshipOptions) &&
          optional(game.last, validBattleshipPlayers) &&
          optional(game.players, validBattleshipPlayers) &&
          optional(game.playerDraft, (draft) => validBattleshipPlayers(draft, false)) &&
          optional(
            game.history,
            (history) => Array.isArray(history) && history.every(validBattleshipHistoryEntry),
          ) &&
          (game.draft == null || Boolean(restorePlacementDraft(game.active, game.draft))),
      ) ||
      !optional(value.games.paperSoccer, (game) => gameSection(game, 'paperSoccer')) ||
      !optional(
        value.games.rabbitRace,
        (game) =>
          gameSection(game, 'rabbitRace') &&
          optional(
            game.options,
            (options) =>
              record(options) &&
              validDifficulty(options.difficulty) &&
              optional(options.drawBushes, boolean),
          ),
      ) ||
      !optional(value.games.racetrack, (game) => gameSection(game, 'racetrack')) ||
      !optional(value.games.fourInARow, (game) => gameSection(game, 'fourInARow')) ||
      !Object.keys(models).every((name) =>
        versioned || Object.hasOwn(value.games, name) ? gameSection(value.games[name], name) : true,
      )
    ) {
      return null;
    }
    return normalizeImportedStore(value);
  } catch {
    return null;
  }
}

export function replaceStore(previous, incoming, storage = localStorage) {
  const replacement = JSON.stringify(incoming);
  storage.setItem(importBackupKey, exportStore(previous));
  storage.setItem(storageKey, replacement);
}
