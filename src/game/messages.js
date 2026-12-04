import { captureMessageThresholds } from '../constants.js';
import { t } from '../i18n.js';

export function captureMessage(streak) {
  const threshold = captureMessageThresholds.find((value) => streak >= value);
  return threshold ? t(`capture.${threshold}`) : '';
}
