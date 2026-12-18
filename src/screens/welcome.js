import { doodles } from '../constants.js';
import { t } from '../i18n.js';

export function renderWelcome(settings) {
  const audioLabel = t(settings.ambient ? 'welcome.quietClassroom' : 'welcome.hearClassroom');
  const paperWear =
    '<div class="paper-details welcome-paper-details" aria-hidden="true"><span class="paper-texture corner-fold"></span><span class="paper-texture erased-smudge"></span></div>';
  const muted = settings.sound === false;
  const mutedNote = muted
    ? `<p id="welcome-sound-disabled" class="sound-disabled-note">${t('game.soundDisabled')}</p>`
    : '';
  return `<div class="center splash-page">${paperWear}${doodles}<h1 class="splash-title"><span class="splash-title-line splash-title-kicker">${t('welcome.kicker')}</span><span class="splash-title-line splash-title-name">Paper &amp; Pencil Games</span></h1><p class="splash-memory">${t('welcome.memory')}</p><button class="splash-start" data-action="splash-start">${t('welcome.begin')}</button><button class="splash-audio" data-action="splash-audio" aria-label="${t('welcome.classroomAmbience')}" aria-pressed="${settings.ambient}"${muted ? ' disabled aria-describedby="welcome-sound-disabled"' : ''}>${audioLabel}</button>${mutedNote}</div>`;
}
