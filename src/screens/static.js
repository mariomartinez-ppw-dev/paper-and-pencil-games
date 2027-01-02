import { formatNumber, getLocale, t } from '../i18n.js';
import { paperStyles } from '../state/app-store.js';
import { renderIllustratedRules } from './rules.js';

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
    rows
      .flatMap((y) =>
        columns.map((x) => `<circle class="rabbit-point" cx="${x}" cy="${y}" r="2"/>`),
      )
      .join('');
  const horizontal = (x, y) => [x, y, x + 40, y];
  const vertical = (x, y) => [x, y, x, y + 40];
  const square = (x, y) => [
    horizontal(x, y),
    horizontal(x, y + 40),
    vertical(x, y),
    vertical(x + 40, y),
  ];
  const lines = (edges, detail = '') => {
    const path = edges
      .map(([x, y, endX, endY], index) => {
        const bend = [-0.8, 1.2, -1.4][index % 3];
        const midX = (x + endX) / 2 + (x === endX ? bend : 0);
        const midY = (y + endY) / 2 + (y === endY ? bend : 0);
        return `M${x} ${y}Q${midX} ${midY} ${endX} ${endY}`;
      })
      .join('');
    return `<path class="rabbit-grid${detail ? ` dots-rules-${detail}` : ''}" d="${path}"/>`;
  };
  const boxHatches = [
    'M5 13Q8 9 12 6M5 22Q13 13 22 5M6 31Q17 18 30 6M10 35Q23 21 35 10M19 35Q27 27 35 19M28 35Q32 31 35 26',
    'M5 16Q10 10 15 5M6 26Q16 14 25 5M6 35Q18 20 34 6M16 35Q25 25 35 15M25 35Q31 29 35 24',
    'M6 13Q9 8 13 6M5 22Q12 15 22 5M5 31Q18 17 30 5M11 35Q23 22 35 11M19 35Q29 25 35 20M28 34Q31 30 35 27',
    'M5 15Q10 10 14 6M5 24Q15 14 24 6M6 33Q18 19 33 5M13 35Q22 25 35 13M22 35Q28 29 35 22M30 35L35 29',
    'M6 14Q9 10 14 5M5 24Q16 13 24 5M6 32Q18 19 32 6M12 35Q23 24 35 13M21 35Q28 27 35 21M29 35Q31 31 35 29',
  ];
  const label = (x, y, player) =>
    `<text class="dots-rules-label" x="${x}" y="${y}">${t(`rules.playerMark.${player + 1}`)}</text>`;
  const box = (x, y, hatch, player = 0) =>
    `<g transform="translate(${x} ${y})"><path class="dots-rules-hatch${player === 1 ? ' blue' : ''}" d="${boxHatches[hatch]}"${player === 1 ? ' transform="translate(40 0) scale(-1 1)"' : ''}/>${label(20, 20, player)}</g>`;

  const steps = [
    [
      'draw',
      `${lines([horizontal(40, 25)], 'guide')}${lines([horizontal(40, 65)])}${dots([40, 80], [25, 65])}${label(60, 52, 0)}`,
    ],
    [
      'close',
      `${lines([horizontal(40, 25), vertical(40, 25), vertical(80, 25)])}${lines([horizontal(40, 65)], 'move')}${box(40, 25, 0)}${dots([40, 80], [25, 65])}`,
    ],
    [
      'again',
      `${lines(square(20, 25))}${lines([vertical(100, 25)], 'move')}${lines([horizontal(60, 25), horizontal(60, 65)], 'guide')}${box(20, 25, 1)}${dots([20, 60, 100], [25, 65])}`,
    ],
    [
      'win',
      `${lines([
        ...[5, 45, 85].flatMap((y) => [horizontal(20, y), horizontal(60, y)]),
        ...[20, 60, 100].flatMap((x) => [vertical(x, 5), vertical(x, 45)]),
      ])}${box(20, 5, 2)}${box(60, 5, 0)}${box(20, 45, 3)}${box(60, 45, 4, 1)}${dots([20, 60, 100], [5, 45, 85])}`,
    ],
  ];
  return renderIllustratedRules({
    className: 'dots-rules',
    objective: t('rules.tagline'),
    menuAction: 'menu',
    steps: steps.map(([key, diagram], index) => ({
      title: `${formatNumber(index + 1)}. ${t(`rules.${key}.title`)}`,
      body: t(`rules.${key}.body`),
      illustration: `<svg class="rules-diagram dots-rules-board" viewBox="0 0 120 90" aria-hidden="true" focusable="false">${diagram}</svg>`,
    })),
  });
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
