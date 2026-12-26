import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { renderRankedPlayers } from '../../screens/players.js';
import { matchPlayerStats, rankMatchPlayers } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';
import { gameIds } from '../registry.js';

export function renderFourInARowPlayers(store) {
  return renderRankedPlayers(
    gameIds.fourInARow,
    rankMatchPlayers(store.players, store.games.fourInARow.history, getLocale()),
  );
}

export function renderFourInARowPlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  if (!player) return null;
  const { rows, wins, losses } = matchPlayerStats(store.games.fourInARow.history, id);
  const draws = rows.filter((entry) => entry.winnerId === null).length;
  const rate = rows.length ? Math.round((wins / rows.length) * 100) : 0;
  const history = rows
    .slice()
    .reverse()
    .map((entry) => {
      const opponent = entry.players.find((candidate) => candidate.id !== id);
      const outcome = entry.winnerId === null ? 'draw' : entry.winnerId === id ? 'win' : 'loss';
      return `<article>${escapeHtml(displayPlayerName(opponent))} · ${t(`players.result.${outcome}`)}<br><small>${formatDate(entry.date)}</small></article>`;
    })
    .join('');
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', wins)} · ${plural('players.losses', losses - draws)} · ${plural('players.draws', draws)}<br>${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${history}</div><button data-action="four-in-a-row-players">${t('common.back')}</button>`;
}
