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

export function loadStore(storage = localStorage) {
  let stored = {};
  try {
    stored = JSON.parse(storage.getItem(storageKey)) || {};
  } catch {
    console.warn('Storage unavailable');
  }

  const history = stored.history ?? [];
  const last = stored.last ?? defaults.last.map((player) => ({ ...player }));
  const players = (stored.players ?? []).map((player) => {
    const profile = { ...player };
    delete profile.color;
    const color = preferredColor(player, last, history);
    return color ? { ...profile, color } : profile;
  });

  return {
    ...defaults,
    ...stored,
    players,
    history,
    settings: { ...defaults.settings, ...stored.settings },
    last,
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
