import { doodles } from '../constants.js';
import { t } from '../i18n.js';

export function renderWelcome(settings) {
  return `<div class="center splash-page">${doodles}<h1 class="splash-title"><span class="splash-title-line splash-title-kicker">${t('welcome.kicker')}</span><span class="splash-title-line splash-title-name">Paper &amp; Pencil Games</span></h1><button class="splash-start" data-action="splash-start">${t('welcome.begin')}</button><button class="splash-audio" data-action="splash-audio" aria-pressed="${settings.ambient}">${t('welcome.classroomSound', { state: t(settings.ambient ? 'common.on' : 'common.off') })}</button></div>`;
}
