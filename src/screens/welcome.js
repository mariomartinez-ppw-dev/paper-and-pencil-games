import { doodles } from '../constants.js';
import { t } from '../i18n.js';

const columnCount = 24;
const tableRows = [
  { factor: 0, lastColumn: 25 },
  { factor: 4, lastColumn: 22 },
  { factor: 5, lastColumn: 19 },
  { factor: 6, lastColumn: 14 },
  { factor: 7, lastColumn: 9 },
  { factor: 8, lastColumn: 4 },
];

const tableNumbers = tableRows
  .flatMap(({ factor, lastColumn }) =>
    Array.from({ length: columnCount }, (_, index) => {
      const column = index + 1;
      if (index === 0) return `<span>${factor || '×'}</span>`;
      if (!factor) return `<span>${column}</span>`;
      if (factor === 7 && column === 7)
        return '<span class="times-table-corrected"><s>48</s>49</span>';
      const blank =
        column > lastColumn || (factor >= 6 && column > 8 && (column + factor) % 4 === 0);
      return `<span>${blank ? '' : factor * column}</span>`;
    }),
  )
  .join('');

const tableDividers = Array.from({ length: columnCount - 1 }, (_, index) => {
  const x = (index + 1) * 30;
  return `M${x + (index % 3) - 1} ${index % 4}q${2 - (index % 5)} 25 0 54t${(index % 3) - 1} ${58 + ((index * 7) % 16)}`;
}).join('');

const timesTable = `<div class="doodle welcome-times-table" aria-hidden="true">
  <div class="times-table-sheet">
    <svg class="times-table-grid" viewBox="0 0 ${columnCount * 30} 126" preserveAspectRatio="none">
      <path vector-effect="non-scaling-stroke" d="M0 21q39 -2 80 0t105 0 107 -1 110 1 123 -1 152 1M0 42q58 3 126 0t119 1 137 -1 133 1 180 -1M0 63q46 -2 96 0t123 0 108 1 111 -1 137 0 101 1M0 84q45 2 89 0t96 1 130 -1 101 1 131 -1 108 1M0 105q38 -2 83 0t89 0 107 1 100 -1 114 1 100 -1"/>
      <path vector-effect="non-scaling-stroke" d="${tableDividers}"/>
    </svg>
    <div class="times-table-numbers">${tableNumbers}</div>
  </div>
</div>`;

export function welcomeSoundStatus(enabled) {
  return t(enabled ? 'common.on' : 'common.off');
}

export function renderWelcome(settings) {
  const paperWear =
    '<div class="paper-details welcome-paper-details" aria-hidden="true"><span class="paper-texture corner-fold"></span><span class="paper-texture erased-smudge"></span></div>';
  const muted = settings.sound === false;
  const ambient = !muted && Boolean(settings.ambient);
  const mutedNote = muted
    ? `<p id="welcome-sound-disabled" class="sound-disabled-note">${t('game.soundDisabled')}</p>`
    : '';
  return `<div class="center splash-page">${paperWear}${timesTable}${doodles}<h1 class="splash-title"><span class="splash-title-line splash-title-kicker">${t('welcome.kicker')}</span><span class="splash-title-line splash-title-name">${t('welcome.title')}</span></h1><p class="splash-memory">${t('welcome.memory')}</p><button type="button" class="splash-start" data-action="splash-start">${t('welcome.begin')}</button><button type="button" class="splash-audio" data-action="splash-audio" aria-label="${t('settings.ambient')}" aria-pressed="${ambient}"${muted ? ' disabled aria-describedby="welcome-sound-disabled"' : ''}>${t('settings.ambient')}: <span class="splash-audio-status" aria-hidden="true">${welcomeSoundStatus(ambient)}</span></button>${mutedNote}</div>`;
}
