import { playerStats, rankedPlayers } from '../state/app-store.js';
import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../i18n.js';
import { escapeHtml } from '../utils.js';

export function renderPlayers(store) {
  const content = store.players.length
    ? rankedPlayers(store, getLocale())
        .map(({ player, stats }) => {
          return `<button data-player="${escapeHtml(player.id)}">${escapeHtml(displayPlayerName(player))}<br><small>${plural('players.wins', stats.wins)} · ${plural('players.games', stats.rows.length)} · ${plural('players.boxes', stats.boxes)}</small></button>`;
        })
        .join('')
    : `<p>${t('players.empty')}</p>`;

  return `<h2>${t('players.title')}</h2><div class="history">${content}</div><button data-action="menu">${t('common.back')}</button>`;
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
      const result = score > opponentScore ? 'win' : score < opponentScore ? 'loss' : 'draw';
      return `<article>${escapeHtml(displayPlayerName(entry.players[1 - index]))} · ${formatNumber(score)}–${formatNumber(opponentScore)} · ${t(`players.result.${result}`)}<br><small>${formatDate(entry.date)} · ${formatNumber(entry.n)} × ${formatNumber(entry.n)}</small></article>`;
    })
    .join('');

  const rate = stats.rows.length ? Math.round((stats.wins / stats.rows.length) * 100) : 0;
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', stats.wins)} · ${plural('players.losses', stats.losses)} · ${plural('players.draws', stats.draws)}<br>${plural('players.boxesCaptured', stats.boxes)} · ${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${history}</div><button data-action="players">${t('common.back')}</button>`;
}
