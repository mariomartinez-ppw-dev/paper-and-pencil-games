import { gameIds } from '../games/registry.js';

const recencyKey = 'paper-pencil-recent-games-v1';
let recentGames = [];

function readRecency() {
  try {
    const saved = JSON.parse(localStorage.getItem(recencyKey));
    return Array.isArray(saved) ? saved : recentGames;
  } catch {
    return recentGames;
  }
}

export function recordPlayedGame(id) {
  const previous = readRecency();
  if (previous[0] === id) return;
  recentGames = [id, ...previous.filter((candidate) => candidate !== id)].filter((candidate) =>
    Object.values(gameIds).includes(candidate),
  );
  try {
    localStorage.setItem(recencyKey, JSON.stringify(recentGames));
  } catch {
    // Keep the order for this tab when storage is unavailable.
  }
}

export function battleshipProgress({ active, players }) {
  return active && { ...active, players };
}

export function activeGamesFor(store) {
  return new Map(
    Object.entries(gameIds).flatMap(([key, id]) => {
      const entry = store.games[key];
      const game = entry?.active;
      if (!game || game.done || game.phase === 'finished') return [];
      return [[id, id === gameIds.battleship ? battleshipProgress(entry) : game]];
    }),
  );
}

export function mostRecentActiveGame(activeGames) {
  return readRecency().find((id) => activeGames.has(id)) ?? activeGames.keys().next().value;
}
