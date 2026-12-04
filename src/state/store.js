import { palette } from '../constants.js';
import { displayPlayerName } from '../i18n.js';

const storageKey = 'dots-notebook-v1';

const defaults = {
  players: [],
  history: [],
  settings: {
    language: 'auto',
    theme: 'system',
    sound: true,
    ambient: true,
    vibration: false,
  },
  last: [
    { name: '', color: palette[7] },
    { name: '', color: palette[11] },
  ],
};

export function loadStore(storage = localStorage) {
  let stored = {};
  try {
    stored = JSON.parse(storage.getItem(storageKey)) || {};
  } catch {
    console.warn('Storage unavailable');
  }

  return {
    ...defaults,
    ...stored,
    players: stored.players ?? [],
    history: stored.history ?? [],
    settings: { ...defaults.settings, ...stored.settings },
    last: stored.last ?? defaults.last.map((player) => ({ ...player })),
  };
}

export function saveStore(store, storage = localStorage) {
  try {
    storage.setItem(storageKey, JSON.stringify(store));
  } catch {
    console.warn('Storage unavailable');
  }
}

export function playerStats(store, id) {
  const rows = store.history.filter((entry) => entry.players.some((player) => player.id === id));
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
