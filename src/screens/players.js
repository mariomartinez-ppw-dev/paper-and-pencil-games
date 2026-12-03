import { playerStats, rankedPlayers } from '../state/store.js';
import { escapeHtml } from '../utils.js';

export function renderPlayers(store) {
  const content = store.players.length
    ? rankedPlayers(store)
        .map(({ player, stats }) => {
          return `<button data-player="${escapeHtml(player.id)}">${escapeHtml(player.name)}<br><small>${stats.wins} wins · ${stats.rows.length} games · ${stats.boxes} boxes</small></button>`;
        })
        .join('')
    : '<p>No players yet.</p>';

  return `<h2>Players &amp; Scores</h2><div class="history">${content}</div><button data-action="menu">Back</button>`;
}

export function renderPlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  if (!player) return null;
  const stats = playerStats(store, id);
  const history = stats.rows
    .slice()
    .reverse()
    .map((entry) => {
      const index = entry.players.findIndex((candidate) => candidate.id === id);
      const score = entry.scores[index];
      const opponentScore = entry.scores[1 - index];
      const result = score > opponentScore ? 'Win' : score < opponentScore ? 'Loss' : 'Draw';
      return `<article>${escapeHtml(entry.players[1 - index].name)} · ${score}–${opponentScore} · ${result}<br><small>${new Date(entry.date).toLocaleDateString('en')} · ${entry.n} × ${entry.n}</small></article>`;
    })
    .join('');

  return `<h2>${escapeHtml(player.name)}</h2><p>${stats.wins} wins · ${stats.losses} losses · ${stats.draws} draws<br>${stats.boxes} boxes captured · ${stats.rows.length ? Math.round((stats.wins / stats.rows.length) * 100) : 0}% win rate</p><div class="history">${history}</div><button data-action="players">Back</button>`;
}
