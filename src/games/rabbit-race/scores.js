import { displayPlayerName, formatDate, formatNumber, getLocale, plural, t } from '../../i18n.js';
import { renderRankedPlayers } from '../../screens/players.js';
import { matchPlayerStats, rankMatchPlayers } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';
import { gameIds } from '../registry.js';
import { validDifficulty } from './difficulty.js';

export function renderRabbitPlayers(store) {
  return renderRankedPlayers(
    gameIds.rabbitRace,
    rankMatchPlayers(store.players, store.games.rabbitRace.history, getLocale()),
  );
}

export function renderRabbitPlayerDetails(store, id) {
  const player = store.players.find((profile) => profile.id === id);
  if (!player) return null;
  const { rows, wins, losses } = matchPlayerStats(store.games.rabbitRace.history, id);
  const draws = rows.filter(({ winnerId }) => winnerId === null).length;
  const matches = rows
    .slice()
    .reverse()
    .map((entry) => {
      const opponent = entry.players.find((candidate) => candidate.id !== id);
      if (!opponent) return '';
      const outcome = entry.winnerId === null ? 'draw' : entry.winnerId === id ? 'win' : 'loss';
      const difficulty = validDifficulty(entry.difficulty)
        ? ` · ${escapeHtml(t(`rabbit.paths.${entry.difficulty}`))}`
        : '';
      return `<article>${escapeHtml(displayPlayerName(opponent))} · ${t(`players.result.${outcome}`)}<br><small>${formatDate(entry.date)}${difficulty}</small></article>`;
    })
    .join('');
  const rate = rows.length ? Math.round((wins / rows.length) * 100) : 0;
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', wins)} · ${plural('players.losses', losses - draws)} · ${plural('players.draws', draws)}<br>${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${matches}</div><button data-action="rabbit-race-players">${t('common.back')}</button>`;
}
