import { doodles } from '../constants.js';

export function renderWelcome(settings) {
  return `<div class="center splash-page">${doodles}<h1 class="splash-title"><span class="splash-title-line splash-title-kicker">Let's play</span><span class="splash-title-line splash-title-name">Dots &amp; Boxes</span></h1><button class="splash-start" data-action="splash-start">Tap to begin →</button><button class="splash-audio" data-action="splash-audio" aria-pressed="${settings.ambient}">Classroom sound: ${settings.ambient ? 'On' : 'Off'}</button></div>`;
}
