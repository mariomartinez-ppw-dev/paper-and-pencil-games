import { getLocale, t } from '../i18n.js';
import { paperStyles } from '../state/app-store.js';

const ambientDescriptionId = 'settings-ambient-description';

export function ambientDescriptionIds(soundEnabled) {
  return soundEnabled ? ambientDescriptionId : `${ambientDescriptionId} settings-sound-disabled`;
}

export function renderSettings(settings, { vibrationSupported = false } = {}) {
  const themes = ['system', 'light', 'dark']
    .map(
      (theme) =>
        `<option ${settings.theme === theme ? 'selected' : ''} value="${theme}">${t(`settings.theme.${theme}`)}</option>`,
    )
    .join('');
  const help = (id, key) => `<p class="setting-description" id="${id}">${t(key)}</p>`;
  const toggle = (key, descriptionId) => {
    const isAmbient = key === 'ambient';
    const disabled = isAmbient && !settings.sound;
    const descriptions = isAmbient ? ambientDescriptionIds(settings.sound) : descriptionId;
    const title = t(`settings.${key}`);
    const text = descriptionId
      ? `<span class="setting-toggle-text"><span id="settings-${key}-label">${title}</span><span class="setting-description" id="${descriptionId}">${t(`settings.${key}Description`)}</span></span>`
      : title;
    return `<label class="setting-row">${text}<input type="checkbox" data-setting="${key}"${settings[key] ? ' checked' : ''}${disabled ? ' disabled' : ''}${descriptionId ? ` aria-labelledby="settings-${key}-label" aria-describedby="${descriptions}"` : ''}></label>`;
  };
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
      ${toggle('skipPlayerSetup', 'settings-skipPlayerSetup-description')}
    </section>
    <section class="settings-section" aria-labelledby="settings-appearance">
      <h3 id="settings-appearance">${t('settings.appearance')}</h3>
      <label class="setting-row">${t('settings.theme')} <span class="setting-select"><select data-setting="theme">${themes}</select></span></label>
      <div class="setting-row paper-row">
        <span id="settings-paper-label">${t('settings.paper')}</span>
        <span class="setting-select">
          <button class="paper-toggle" type="button" data-action="toggle-paper" aria-labelledby="settings-paper-label settings-paper-name" aria-expanded="false" aria-controls="settings-paper-choices">
            <span class="paper-preview" aria-hidden="true"><span class="paper-swatch" data-paper="${settings.paper}"></span></span>
            <span id="settings-paper-name">${t(`settings.paper.${settings.paper}`)}</span>
          </button>
        </span>
      </div>
      <fieldset class="paper-settings" id="settings-paper-choices" aria-labelledby="settings-paper-label" hidden>
        <div class="paper-choices">${papers}</div>
      </fieldset>
    </section>
    <section class="settings-section" aria-labelledby="settings-feedback">
      <h3 id="settings-feedback">${t('settings.feedback')}</h3>
      ${toggle('sound')}
      ${toggle('ambient', ambientDescriptionId)}
      ${vibrationSupported ? toggle('vibration') : ''}
      ${mutedNote}
    </section>
    <section class="settings-section" aria-labelledby="settings-data">
      <h3 id="settings-data">${t('settings.data')}</h3>
      <div class="settings-data-actions">
        <button data-action="export" aria-describedby="settings-data-description">${t('settings.export')}</button>
        <button data-action="import" aria-describedby="settings-data-description">${t('settings.import')}</button>
        <input type="file" id="import-file" accept=".json,application/json" hidden>
      </div>
      ${help('settings-data-description', 'settings.dataDescription')}
      <p id="import-status" role="status" tabindex="-1"></p>
    </section>
    <section class="settings-section" aria-labelledby="settings-about">
      <h3 id="settings-about">${t('settings.about')}</h3>
      <button type="button" class="setting-row settings-credits" data-action="credits">${t('credits.title')}</button>
    </section>
    <button data-action="catalog">${t('common.back')}</button>
  </section>`;
}

export function renderRules() {
  const dots = (columns, rows) =>
    rows.flatMap((y) => columns.map((x) => `<path class="pencil-dot" d="M${x} ${y}h0"/>`)).join('');
  const box = (x, y, player = 1) =>
    `<rect class="rules-box-fill player-${player}" x="${x}" y="${y}" width="1" height="1"/><text class="rules-box-mark" x="${x + 0.5}" y="${y + 0.5}">${t(`rules.playerMark.${player}`)}</text>`;

  const steps = [
    [
      'draw',
      `<path class="rules-stroke pending dashed" d="M1 1H2"/><path class="rules-stroke dots-rules-latest" d="M1 2H2"/>${dots([1, 2], [1, 2])}<text class="rules-pencil-mark" x="1.5" y="1.67">${t('rules.playerMark.1')}</text>`,
    ],
    [
      'close',
      `${box(1, 1)}<path class="rules-stroke dots-rules-previous" d="M1 2V1H2V2"/><path class="rules-stroke dots-rules-latest" d="M1 2H2"/>${dots([1, 2], [1, 2])}`,
    ],
    [
      'again',
      `${box(0.5, 1)}<path class="rules-stroke" d="M.5 1H1.5V2H.5Z"/><path class="rules-stroke pending dashed" d="M1.5 1H2.5M1.5 2H2.5"/><path class="rules-stroke dots-rules-latest" d="M2.5 1V2"/>${dots([0.5, 1.5, 2.5], [1, 2])}`,
    ],
    [
      'win',
      `${box(0.5, 0.5)}${box(1.5, 0.5)}${box(0.5, 1.5)}${box(1.5, 1.5, 2)}<path class="rules-stroke" d="M.5 .5H2.5M.5 1.5H2.5M.5 2.5H2.5M.5 .5V2.5M1.5 .5V2.5M2.5 .5V2.5"/>${dots([0.5, 1.5, 2.5], [0.5, 1.5, 2.5])}`,
    ],
  ]
    .map(
      ([key, diagram], index) =>
        `<article class="rules-step"><div class="rules-illustration"><svg class="rules-diagram dots-rules-board" viewBox=".125 .35 2.75 2.3" aria-hidden="true" focusable="false">${diagram}</svg></div><div class="rules-copy"><h3><span>${index + 1}.</span> ${t(`rules.${key}.title`)}</h3><p>${t(`rules.${key}.body`)}</p></div></article>`,
    )
    .join('');

  return `<section class="static-page rules-page"><header><h2>${t('menu.rules')}</h2><p class="rules-tagline">${t('rules.tagline')}</p></header><div class="rules-steps">${steps}</div><button data-action="menu">${t('common.back')}</button></section>`;
}

export function renderCredits() {
  const sources = [
    ['pencil', 'https://github.com/mariomartinez-ppw-dev/paper-and-pencil-games#readme'],
    ['ambience', 'https://freesound.org/people/doom.blu/sounds/636033/'],
    ['paper', 'https://ambientcg.com/view?id=Paper001'],
    ['colors', 'https://www.lexaloffle.com/pico-8.php?page=faq'],
  ];
  const attributions = sources
    .map(([key, url]) => {
      const source = `<a href="${url}" target="_blank" rel="noopener">${t(`credits.${key}.source`)}</a>`;
      return `<li><strong>${t(`credits.${key}.label`)}</strong> · ${t(`credits.${key}.detail`, { source })}</li>`;
    })
    .join('');

  return `<section class="static-page credits-page" aria-label="${t('credits.title')}">
    <div class="credits-content">
      <figure class="credits-figure">
        <div class="credits-illustration" role="img" aria-label="${t('credits.illustration')}"></div>
        <figcaption>${t('credits.caption')}</figcaption>
      </figure>
      <header>
        <h2>${t('credits.prototype')}</h2>
        <p>${t('credits.body')}</p>
      </header>
      <ul class="credits-attributions" role="list">${attributions}</ul>
    </div>
    <button data-action="settings">${t('common.back')}</button>
  </section>`;
}
