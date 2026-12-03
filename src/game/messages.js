import { captureMessages } from '../constants.js';

const captureMessageThresholds = Object.keys(captureMessages)
  .map(Number)
  .sort((first, second) => second - first);

export function captureMessage(streak) {
  const threshold = captureMessageThresholds.find((value) => streak >= value);
  return threshold ? captureMessages[threshold] : '';
}
