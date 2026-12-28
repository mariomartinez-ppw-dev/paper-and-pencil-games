import { palette } from '../constants.js';
import {
  defaultOptions as defaultBattleshipOptions,
  restoreGame as restoreBattleshipGame,
  validOptions as validBattleshipOptions,
} from '../games/battleship/Game.js';
import { battleshipSizes } from '../games/battleship/fleet.js';
import { restorePlacementDraft } from '../games/battleship/placement.js';
import { restoreGame as restoreFourInARow } from '../games/four-in-a-row/Game.js';
import { restoreGame as restorePaperSoccerGame } from '../games/paper-soccer/Game.js';
import { restoreGame as restoreRacetrackGame } from '../games/racetrack/Game.js';
import { defaultDifficulty, validDifficulty } from '../games/rabbit-race/difficulty.js';
import {
  defaultDrawBushes,
  restoreGame as restoreRabbitRaceGame,
} from '../games/rabbit-race/Game.js';
import { displayPlayerName } from '../i18n.js';

export const storageKey = 'paper-pencil-games-v1';
export const legacyStorageKey = 'dots-notebook-v1';
export const paperStyles = ['fine-grid', 'large-grid', 'ruled', 'dotted', 'double-ruled', 'plain'];

function defaultDotsAndBoxes() {
  return {
    history: [],
    last: [
      { name: '', color: palette[7] },
      { name: '', color: palette[11] },
    ],
  };
}

function defaultTicTacToe() {
  return {
    history: [],
    last: [
      { name: '', color: palette[7] },
      { name: '', color: palette[11] },
    ],
  };
}

function defaultHex() {
  return {
    history: [],
    last: [
      { name: '', color: palette[7] },
      { name: '', color: palette[11] },
    ],
  };
}

function defaultSprouts() {
  return {
    history: [],
    last: [
      { name: '', color: palette[7] },
      { name: '', color: palette[11] },
    ],
  };
}

function defaultHangman() {
  return {
    history: [],
    last: [
      { name: '', autoPlayer: 1 },
      { name: '', autoPlayer: 2 },
    ],
  };
}

function normalizeLoggedMatchStore(saved, restoreGame) {
  const last = [
    { name: '', color: palette[7] },
    { name: '', color: palette[11] },
  ];
  const restoreMatch = (value, done) => {
    const game = restoreGame(value);
    return game?.done === done && Array.isArray(value.players) && value.players.length === 2
      ? { ...game, players: value.players }
      : null;
  };
  return {
    last: Array.isArray(saved?.last) ? saved.last : last,
    history: Array.isArray(saved?.history) ? saved.history : [],
    draft: saved?.draft,
    active: restoreMatch(saved?.active, false),
    completed: restoreMatch(saved?.completed, true),
  };
}

function normalizeRabbitRaceStore(saved) {
  const gameStore = normalizeLoggedMatchStore(saved, restoreRabbitRaceGame);
  const validColor = (color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
  for (const game of [gameStore.active, gameStore.completed]) {
    if (!game) continue;
    const first = validColor(game.players[0].color) ? game.players[0].color : '#17648b';
    const second = game.players[1].color;
    game.players = [
      { ...game.players[0], color: first },
      {
        ...game.players[1],
        color:
          validColor(second) && second.toLowerCase() !== first.toLowerCase()
            ? second
            : first.toLowerCase() === '#a52854'
              ? '#17648b'
              : '#a52854',
      },
    ];
  }
  return gameStore;
}

const defaultSettings = {
  language: 'auto',
  theme: 'system',
  paper: paperStyles[0],
  skipPlayerSetup: false,
  sound: true,
  dotsMoveSound: true,
  ticTacToeMoveSound: true,
  hexMoveSound: true,
  sproutsMoveSound: true,
  battleshipMoveSound: true,
  paperSoccerMoveSound: true,
  rabbitRaceMoveSound: true,
  racetrackMoveSound: true,
  fourInARowMoveSound: true,
  hangmanEffects: false,
  ambient: false,
  vibration: false,
};

function paletteColor(color) {
  if (typeof color !== 'string') return null;
  return palette.find((candidate) => candidate.toLowerCase() === color.toLowerCase()) ?? null;
}

function preferredColor(player, last, history) {
  const saved = paletteColor(player.color);
  if (saved) return saved;

  const lastPlayer = last.find((candidate) => candidate.id === player.id);
  const lastColor = paletteColor(lastPlayer?.color);
  if (lastColor) return lastColor;

  for (let index = history.length - 1; index >= 0; index--) {
    const historicalPlayer = history[index].players?.find(
      (candidate) => candidate.id === player.id,
    );
    const historicalColor = paletteColor(historicalPlayer?.color);
    if (historicalColor) return historicalColor;
  }

  return null;
}

function readJson(storage, key) {
  let value;
  try {
    value = storage.getItem(key);
  } catch {
    console.warn('Storage unavailable');
    return { found: true, value: null };
  }
  if (!value) return { found: false, value: null };
  try {
    return { found: true, value: JSON.parse(value) };
  } catch {
    console.warn('Storage unavailable');
    return { found: true, value: null };
  }
}

export function legacyToCurrent(stored) {
  const dots = defaultDotsAndBoxes();
  for (const key of ['active', 'completed', 'draft', 'history', 'last']) {
    if (stored[key] !== undefined) dots[key] = stored[key];
  }
  return {
    version: 1,
    settings: stored.settings,
    players: stored.players,
    games: {
      dotsAndBoxes: dots,
      ticTacToe: defaultTicTacToe(),
      hex: defaultHex(),
      sprouts: defaultSprouts(),
      hangman: defaultHangman(),
    },
  };
}

export const defaultBattleshipPlayers = [
  { id: 'player-1', name: '', autoPlayer: 1 },
  { id: 'player-2', name: '', autoPlayer: 2 },
];

export function validBattleshipPlayers(players, requireIds = true) {
  return (
    Array.isArray(players) &&
    players.length === 2 &&
    players.every(
      (player) =>
        typeof player?.name === 'string' &&
        (player.id === undefined
          ? !requireIds
          : typeof player.id === 'string' && Boolean(player.id)) &&
        (player.autoPlayer === undefined || [1, 2].includes(player.autoPlayer)) &&
        (player.color === undefined ||
          (typeof player.color === 'string' &&
            /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(player.color))),
    ) &&
    (!requireIds || players[0].id !== players[1].id)
  );
}

export function battleshipHistoryEntry(game, date = new Date().toISOString(), players) {
  return {
    date,
    winner: game.winner,
    size: game.options.size,
    salvo: game.options.salvo,
    ...(players ? { players } : {}),
  };
}

export function validBattleshipHistoryEntry(entry) {
  return (
    (entry?.winner === 0 || entry?.winner === 1) &&
    battleshipSizes.includes(entry.size) &&
    typeof entry.salvo === 'boolean' &&
    (entry.players === undefined || validBattleshipPlayers(entry.players)) &&
    (entry.date === null ||
      (typeof entry.date === 'string' && Number.isFinite(Date.parse(entry.date))))
  );
}

function normalizeFourInARowStore(saved) {
  const section = normalizeLoggedMatchStore(saved, restoreFourInARow);
  const players = (section.active ?? section.completed)?.players;
  if (!players) return section;
  const previous = saved?.session;
  const validWins =
    Array.isArray(previous?.wins) &&
    previous.wins.length === 2 &&
    previous.wins.every((wins) => Number.isSafeInteger(wins) && wins >= 0);
  return {
    ...section,
    session: ticTacToeSessionForPlayers(
      validWins && Array.isArray(previous.playerIds) ? previous : null,
      players,
    ),
  };
}

export function normalizeStore(stored = {}) {
  const dots = { ...defaultDotsAndBoxes(), ...stored.games?.dotsAndBoxes };
  const history = Array.isArray(dots.history) ? dots.history : [];
  const last = Array.isArray(dots.last) ? dots.last : defaultDotsAndBoxes().last;
  const savedPlayers = Array.isArray(stored.players) ? stored.players : [];
  const ticTacToe = { ...defaultTicTacToe(), ...stored.games?.ticTacToe };
  const ticTacToeHistory = Array.isArray(ticTacToe.history) ? ticTacToe.history : [];
  const ticTacToeLast = Array.isArray(ticTacToe.last) ? ticTacToe.last : defaultTicTacToe().last;
  const hex = { ...defaultHex(), ...stored.games?.hex };
  const hexHistory = Array.isArray(hex.history) ? hex.history : [];
  const hexLast = Array.isArray(hex.last) ? hex.last : defaultHex().last;
  const sprouts = { ...defaultSprouts(), ...stored.games?.sprouts };
  const hangman = { ...defaultHangman(), ...stored.games?.hangman };
  const sproutsHistory = Array.isArray(sprouts.history) ? sprouts.history : [];
  const sproutsLast = Array.isArray(sprouts.last) ? sprouts.last : defaultSprouts().last;
  const hangmanHistory = Array.isArray(hangman.history) ? hangman.history : [];
  const hangmanLastSource = Array.isArray(hangman.last) ? hangman.last : defaultHangman().last;
  const hangmanLast = hangmanLastSource.map((player, index) =>
    player.name || player.autoPlayer ? player : { ...player, autoPlayer: index + 1 },
  );
  const players = savedPlayers.map((player) => {
    const profile = { ...player };
    delete profile.color;
    const color = preferredColor(
      player,
      [...last, ...ticTacToeLast, ...hexLast, ...sproutsLast, ...hangmanLast],
      [...history, ...ticTacToeHistory, ...hexHistory, ...sproutsHistory, ...hangmanHistory],
    );
    return color ? { ...profile, color } : profile;
  });

  const settings = { ...defaultSettings, ...stored.settings };
  if (!paperStyles.includes(settings.paper)) settings.paper = defaultSettings.paper;
  if (typeof settings.hangmanKeySound !== 'boolean') {
    settings.hangmanKeySound = Boolean(settings.sound);
  }
  if (typeof settings.battleshipMoveSound !== 'boolean') {
    settings.battleshipMoveSound = defaultSettings.battleshipMoveSound;
  }

  const activeBattleship = restoreBattleshipGame(stored.games?.battleship?.active);
  const savedBattleshipPlayers = stored.games?.battleship?.players;
  const battleshipPlayers =
    activeBattleship && validBattleshipPlayers(savedBattleshipPlayers)
      ? savedBattleshipPlayers
      : undefined;
  const savedBattleshipLast = stored.games?.battleship?.last;
  const savedBattleshipPlayerDraft = stored.games?.battleship?.playerDraft;
  const savedBattleshipHistory = stored.games?.battleship?.history;
  const battleshipHistory = Array.isArray(savedBattleshipHistory)
    ? savedBattleshipHistory.filter(validBattleshipHistoryEntry)
    : activeBattleship?.phase === 'finished'
      ? [battleshipHistoryEntry(activeBattleship, null, battleshipPlayers)]
      : [];
  const savedBattleshipOptions = stored.games?.battleship?.options;
  const { size, salvo, peek } = validBattleshipOptions(savedBattleshipOptions)
    ? savedBattleshipOptions
    : (activeBattleship?.options ?? defaultBattleshipOptions);

  return {
    version: 1,
    settings,
    players,
    games: {
      dotsAndBoxes: { ...dots, history, last },
      ticTacToe: { ...ticTacToe, history: ticTacToeHistory, last: ticTacToeLast },
      hex: { ...hex, history: hexHistory, last: hexLast },
      sprouts: { ...sprouts, history: sproutsHistory, last: sproutsLast },
      hangman: { ...hangman, history: hangmanHistory, last: hangmanLast },
      paperSoccer: normalizeLoggedMatchStore(stored.games?.paperSoccer, restorePaperSoccerGame),
      rabbitRace: {
        ...normalizeRabbitRaceStore(stored.games?.rabbitRace),
        options: {
          difficulty: validDifficulty(stored.games?.rabbitRace?.options?.difficulty)
            ? stored.games.rabbitRace.options.difficulty
            : defaultDifficulty,
          drawBushes:
            typeof stored.games?.rabbitRace?.options?.drawBushes === 'boolean'
              ? stored.games.rabbitRace.options.drawBushes
              : defaultDrawBushes,
        },
      },
      racetrack: normalizeLoggedMatchStore(stored.games?.racetrack, restoreRacetrackGame),
      fourInARow: normalizeFourInARowStore(stored.games?.fourInARow),
      battleship: {
        active: activeBattleship,
        history: battleshipHistory,
        options: { size, salvo, peek },
        draft: restorePlacementDraft(activeBattleship, stored.games?.battleship?.draft),
        ...(validBattleshipPlayers(savedBattleshipLast) ? { last: savedBattleshipLast } : {}),
        ...(battleshipPlayers ? { players: battleshipPlayers } : {}),
        ...(validBattleshipPlayers(savedBattleshipPlayerDraft, false)
          ? { playerDraft: savedBattleshipPlayerDraft }
          : {}),
      },
    },
  };
}

export function loadStore(storage = localStorage) {
  const current = readJson(storage, storageKey);
  if (current.found) {
    if (!current.value) return normalizeStore();
    const value = current.value.games ? current.value : legacyToCurrent(current.value);
    return normalizeStore(value);
  }

  const legacy = readJson(storage, legacyStorageKey);
  if (!legacy.value) return normalizeStore();

  const migrated = normalizeStore(legacyToCurrent(legacy.value));
  try {
    storage.setItem?.(storageKey, JSON.stringify(migrated));
  } catch {
    console.warn('Storage unavailable');
  }
  return migrated;
}

export function saveStore(store, storage = localStorage) {
  try {
    storage.setItem(storageKey, JSON.stringify(store));
  } catch {
    console.warn('Storage unavailable');
  }
}

export function playerStats(store, id) {
  const history = store.games?.dotsAndBoxes?.history ?? [];
  const rows = history.filter((entry) => entry.players.some((player) => player.id === id));
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let boxes = 0;

  for (const entry of rows) {
    const index = entry.players.findIndex((player) => player.id === id);
    const score = entry.scores[index];
    const opponentScore = entry.scores[1 - index];
    boxes += score;
    if (score > opponentScore) wins++;
    else if (score < opponentScore) losses++;
    else draws++;
  }

  return { rows, wins, losses, draws, boxes };
}

export function rankedPlayers(store, locale = 'en') {
  const collator = new Intl.Collator(locale);
  return store.players
    .map((player) => ({ player, stats: playerStats(store, player.id) }))
    .sort((first, second) => {
      const wins = second.stats.wins - first.stats.wins;
      if (wins) return wins;

      const firstRate = first.stats.rows.length ? first.stats.wins / first.stats.rows.length : 0;
      const secondRate = second.stats.rows.length
        ? second.stats.wins / second.stats.rows.length
        : 0;
      const winRate = secondRate - firstRate;
      if (winRate) return winRate;

      return (
        second.stats.boxes - first.stats.boxes ||
        collator.compare(displayPlayerName(first.player), displayPlayerName(second.player))
      );
    });
}

export function ticTacToePlayerStats(store, id) {
  const history = store.games?.ticTacToe?.history ?? [];
  const rows = history.filter((entry) => entry.players.some((player) => player.id === id));
  let wins = 0;
  let losses = 0;
  let draws = 0;

  for (const entry of rows) {
    if (!entry.winnerId) draws++;
    else if (entry.winnerId === id) wins++;
    else losses++;
  }

  return { rows, wins, losses, draws };
}

export function rankedTicTacToePlayers(store, locale = 'en') {
  const collator = new Intl.Collator(locale);
  return store.players
    .map((player) => ({ player, stats: ticTacToePlayerStats(store, player.id) }))
    .filter(({ stats }) => stats.rows.length)
    .sort((first, second) => {
      const wins = second.stats.wins - first.stats.wins;
      if (wins) return wins;
      const firstRate = first.stats.rows.length ? first.stats.wins / first.stats.rows.length : 0;
      const secondRate = second.stats.rows.length
        ? second.stats.wins / second.stats.rows.length
        : 0;
      return (
        secondRate - firstRate ||
        collator.compare(displayPlayerName(first.player), displayPlayerName(second.player))
      );
    });
}

export function ticTacToeSessionForPlayers(previous, players) {
  const playerIds = players.map((player) => player.id);
  const samePair =
    previous?.playerIds?.length === 2 && playerIds.every((id) => previous.playerIds.includes(id));

  if (!samePair) return { playerIds, wins: [0, 0], draws: 0 };
  return {
    playerIds,
    wins: playerIds.map((id) => previous.wins[previous.playerIds.indexOf(id)] ?? 0),
    draws: previous.draws ?? 0,
  };
}

export function matchPlayerStats(history, id) {
  const rows = history.filter((entry) => entry.players.some((player) => player.id === id));
  const wins = rows.filter((entry) => entry.winnerId === id).length;
  return { rows, wins, losses: rows.length - wins };
}

export function rankMatchPlayers(players, history, locale) {
  const collator = new Intl.Collator(locale);
  return players
    .map((player) => ({ player, stats: matchPlayerStats(history, player.id) }))
    .filter(({ stats }) => stats.rows.length)
    .sort((first, second) => {
      const wins = second.stats.wins - first.stats.wins;
      if (wins) return wins;
      const rate =
        second.stats.wins / second.stats.rows.length - first.stats.wins / first.stats.rows.length;
      return (
        rate || collator.compare(displayPlayerName(first.player), displayPlayerName(second.player))
      );
    });
}

export function hexPlayerStats(store, id) {
  return matchPlayerStats(store.games?.hex?.history ?? [], id);
}

export function rankedHexPlayers(store, locale = 'en') {
  return rankMatchPlayers(store.players, store.games?.hex?.history ?? [], locale);
}

export function sproutsPlayerStats(store, id) {
  const history = store.games?.sprouts?.history ?? [];
  const rows = history.filter((entry) => entry.players.some((player) => player.id === id));
  const wins = rows.filter((entry) => entry.winnerId === id).length;
  return { rows, wins, losses: rows.length - wins };
}

export function rankedSproutsPlayers(store, locale = 'en') {
  const collator = new Intl.Collator(locale);
  return store.players
    .map((player) => ({ player, stats: sproutsPlayerStats(store, player.id) }))
    .filter(({ stats }) => stats.rows.length)
    .sort((first, second) => {
      const wins = second.stats.wins - first.stats.wins;
      if (wins) return wins;
      const rate =
        second.stats.wins / second.stats.rows.length - first.stats.wins / first.stats.rows.length;
      return (
        rate || collator.compare(displayPlayerName(first.player), displayPlayerName(second.player))
      );
    });
}

export function hangmanPlayerStats(store, id) {
  const history = store.games?.hangman?.history ?? [];
  const rows = history.filter((entry) => entry.players.some((player) => player.id === id));
  const wins = rows.filter((entry) => entry.winnerId === id).length;
  return { rows, wins, losses: rows.length - wins };
}

export function rankedHangmanPlayers(store, locale = 'en') {
  const collator = new Intl.Collator(locale);
  return store.players
    .map((player) => ({ player, stats: hangmanPlayerStats(store, player.id) }))
    .filter(({ stats }) => stats.rows.length)
    .sort((first, second) => {
      const wins = second.stats.wins - first.stats.wins;
      if (wins) return wins;
      const rate =
        second.stats.wins / second.stats.rows.length - first.stats.wins / first.stats.rows.length;
      return (
        rate || collator.compare(displayPlayerName(first.player), displayPlayerName(second.player))
      );
    });
}
