import { getLocale, t } from '../i18n.js';
import { paperStyles } from '../state/app-store.js';

export function renderSettings(settings) {
  const themes = ['system', 'light', 'dark']
    .map(
      (theme) =>
        `<option ${settings.theme === theme ? 'selected' : ''} value="${theme}">${t(`settings.theme.${theme}`)}</option>`,
    )
    .join('');
  const toggle = (key) =>
    `<label class="setting-row">${t(`settings.${key}`)}<input type="checkbox" data-setting="${key}"${settings[key] ? ' checked' : ''}${key === 'ambient' && !settings.sound ? ' disabled aria-describedby="settings-sound-disabled"' : ''}></label>`;
  const feedback = ['sound', 'ambient', 'vibration'].map(toggle).join('');
  const mutedNote = `<p id="settings-sound-disabled" class="sound-disabled-note"${settings.sound ? ' hidden' : ''}>${t('game.soundDisabled')}</p>`;

  const resolvedLanguage = t(`settings.languageName.${getLocale()}`);
  const languages = [
    ['auto', t('settings.languageAuto', { language: resolvedLanguage })],
    ['es', t('settings.languageName.es')],
    ['en', t('settings.languageName.en')],
  ]
    .map(
      ([language, label]) =>
        `<option ${settings.language === language ? 'selected' : ''} value="${language}">${label}</option>`,
    )
    .join('');

  const papers = paperStyles
    .map(
      (paper) =>
        `<label><input type="radio" name="paper" data-setting="paper" value="${paper}" ${settings.paper === paper ? 'checked' : ''}><span class="paper-swatch" data-paper="${paper}" aria-hidden="true"></span><span>${t(`settings.paper.${paper}`)}</span></label>`,
    )
    .join('');

  return `<section class="settings" aria-labelledby="settings-title">
    <h2 id="settings-title">${t('settings.title')}</h2>
    <section class="settings-section" aria-labelledby="settings-general">
      <h3 id="settings-general">${t('settings.general')}</h3>
      <label class="setting-row">${t('settings.language')} <span class="setting-select"><select data-setting="language">${languages}</select></span></label>
      ${toggle('skipPlayerSetup')}
    </section>
    <section class="settings-section" aria-labelledby="settings-appearance">
      <h3 id="settings-appearance">${t('settings.appearance')}</h3>
      <label class="setting-row">${t('settings.theme')} <span class="setting-select"><select data-setting="theme">${themes}</select></span></label>
      <fieldset class="paper-settings">
        <legend>${t('settings.paper')}</legend>
        <div class="paper-choices">${papers}</div>
      </fieldset>
    </section>
    <section class="settings-section" aria-labelledby="settings-feedback">
      <h3 id="settings-feedback">${t('settings.feedback')}</h3>
      ${feedback}
      ${mutedNote}
    </section>
    <section class="settings-section" aria-labelledby="settings-data">
      <h3 id="settings-data">${t('settings.data')}</h3>
      <div class="settings-data-actions">
        <button data-action="export">${t('settings.export')}</button>
        <button data-action="import">${t('settings.import')}</button>
        <input type="file" id="import-file" accept=".json,application/json" hidden>
      </div>
      <p id="import-status" role="status" tabindex="-1"></p>
    </section>
    <button data-action="catalog">${t('common.back')}</button>
  </section>`;
}

export function renderRules() {
  const playerOne = t('rules.playerMark.1');
  const playerTwo = t('rules.playerMark.2');
  const dot =
    '<path class="rules-dot" d="M-5.2-1.2C-4.9-4-2.7-5.4.4-5.2 3.5-5 5.2-2.8 5.1.3 5 3.4 2.8 5.2-.4 5.1-3.5 5-5.4 2-5.2-1.2Z"/>';

  const drawDiagram = `<svg class="rules-diagram" viewBox="0 0 160 112" aria-hidden="true" focusable="false"><path class="rules-guide-line" d="M28 24Q80 22 132 24"/><path class="rules-player-line" d="M28 88Q80 84 132 88"/><g transform="translate(28 24) rotate(-8)">${dot}</g><g transform="translate(132 24) rotate(5)">${dot}</g><g transform="translate(28 88) rotate(9)">${dot}</g><g transform="translate(132 88) rotate(-6)">${dot}</g><text class="rules-pencil-mark" x="80" y="78">${playerOne}</text></svg>`;

  const closeDiagram = `<svg class="rules-diagram" viewBox="0 0 160 112" aria-hidden="true" focusable="false"><path class="rules-box-fill player-one" d="M30 25Q80 22 130 25L132 88Q80 91 29 87Z"/><path class="rules-finished-line" d="M29 24Q80 22 131 24M29 24Q27 56 29 88M131 24Q134 56 131 88"/><path class="rules-player-line" d="M29 88Q80 92 131 88"/><g transform="translate(29 24) rotate(-8)">${dot}</g><g transform="translate(131 24) rotate(5)">${dot}</g><g transform="translate(29 88) rotate(9)">${dot}</g><g transform="translate(131 88) rotate(-6)">${dot}</g><text class="rules-box-mark" x="80" y="65">${playerOne}</text><path class="rules-again-arrow" d="M141 47C153 51 153 70 140 75M140 75l3-8M140 75l8 2"/></svg>`;

  const againDiagram = `<svg class="rules-diagram" viewBox="0 0 160 112" aria-hidden="true" focusable="false"><path class="rules-box-fill player-one" d="M29 24Q80 22 131 24L131 88Q80 92 29 88Z"/><path class="rules-finished-line" d="M29 24Q80 22 131 24M29 24Q27 56 29 88M131 24Q134 56 131 88M29 88Q80 92 131 88"/><g transform="translate(29 24) rotate(-8)">${dot}</g><g transform="translate(131 24) rotate(5)">${dot}</g><g transform="translate(29 88) rotate(9)">${dot}</g><g transform="translate(131 88) rotate(-6)">${dot}</g><text class="rules-box-mark" x="80" y="65">${playerOne}</text><path class="rules-again-arrow" d="M38 101C70 108 111 107 137 94M137 94l-9 1M137 94l-4 8"/></svg>`;

  const winDiagram = `<svg class="rules-diagram" viewBox="0 0 160 112" aria-hidden="true" focusable="false"><path class="rules-box-fill player-one" d="M27 20Q53 18 79 20L80 55Q53 57 27 55ZM80 20Q106 18 133 20L133 55Q106 57 80 55ZM27 55Q53 53 80 55L80 91Q53 93 27 91Z"/><path class="rules-box-fill player-two" d="M80 55Q106 53 133 55L133 91Q106 93 80 91Z"/><path class="rules-finished-line" d="M27 20Q80 18 133 20M27 55Q80 53 133 55M27 91Q80 93 133 91M27 20Q25 55 27 91M80 20Q82 55 80 91M133 20Q135 55 133 91"/><g transform="translate(27 20) rotate(-8)">${dot}</g><g transform="translate(80 20) rotate(5)">${dot}</g><g transform="translate(133 20) rotate(-6)">${dot}</g><g transform="translate(27 55) rotate(9)">${dot}</g><g transform="translate(80 55) rotate(-4)">${dot}</g><g transform="translate(133 55) rotate(7)">${dot}</g><g transform="translate(27 91) rotate(-5)">${dot}</g><g transform="translate(80 91) rotate(8)">${dot}</g><g transform="translate(133 91) rotate(-9)">${dot}</g><text class="rules-box-mark small" x="53" y="45">${playerOne}</text><text class="rules-box-mark small" x="106" y="45">${playerOne}</text><text class="rules-box-mark small" x="53" y="80">${playerOne}</text><text class="rules-box-mark small" x="106" y="80">${playerTwo}</text></svg>`;

  const steps = [
    ['draw', drawDiagram],
    ['close', closeDiagram],
    ['again', againDiagram],
    ['win', winDiagram],
  ]
    .map(
      ([key, diagram], index) =>
        `<article class="rules-step"><div class="rules-illustration">${diagram}</div><div class="rules-copy"><h3><span>${index + 1}.</span> ${t(`rules.${key}.title`)}</h3><p>${t(`rules.${key}.body`)}</p></div></article>`,
    )
    .join('');

  return `<section class="static-page rules-page"><header><h2>${t('menu.rules')}</h2><p class="rules-tagline">${t('rules.tagline')}</p></header><div class="rules-steps">${steps}</div><button data-action="menu">${t('common.back')}</button></section>`;
}

export function renderCredits() {
  return `<section class="static-page"><h2>${t('credits.title')}</h2><p>${t('credits.prototype')}</p><p>${t('credits.body')}</p><button data-action="catalog">${t('common.back')}</button></section>`;
}
