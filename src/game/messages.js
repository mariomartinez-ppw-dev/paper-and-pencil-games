import { captureMessageThresholds } from '../constants.js';
import { displayPlayerName, formatNumber, t } from '../i18n.js';

export function gameProgressDetail(game) {
  if (game?.phase === 'placement') return t('battleship.place');
  if (game?.turn !== 0 && game?.turn !== 1) return '';
  const player = game.players?.[game.turn];
  const name = player
    ? displayPlayerName(player)
    : t('common.player', { number: formatNumber(game.turn + 1) });
  return t('catalog.turn', { name });
}

export function captureMessage(previousStreak, currentStreak) {
  const threshold = captureMessageThresholds.find(
    (value) => previousStreak < value && value <= currentStreak,
  );
  return threshold ? t(`capture.${threshold}`) : '';
}
