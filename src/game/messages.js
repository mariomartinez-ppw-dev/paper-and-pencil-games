import { captureMessageThresholds } from '../constants.js';
import { t } from '../i18n.js';

export function captureMessage(previousStreak, currentStreak) {
  const threshold = captureMessageThresholds.find(
    (value) => previousStreak < value && value <= currentStreak,
  );
  return threshold ? t(`capture.${threshold}`) : '';
}
