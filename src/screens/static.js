import { getLocale, t } from '../i18n.js';

export function renderSettings(settings) {
  const themes = ['system', 'light', 'dark']
    .map(
      (theme) =>
        `<option ${settings.theme === theme ? 'selected' : ''} value="${theme}">${t(`settings.theme.${theme}`)}</option>`,
    )
    .join('');
  const toggles = [
    ['sound', t('settings.sound')],
    ['ambient', t('settings.ambient')],
    ['vibration', t('settings.vibration')],
  ]
    .map(
      ([key, label]) =>
        `<label>${label}<input type="checkbox" data-setting="${key}" ${settings[key] ? 'checked' : ''}></label>`,
    )
    .join('');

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

  return `<h2>${t('settings.title')}</h2><div class="settings"><label>${t('settings.language')} <select data-setting="language">${languages}</select></label><label>${t('settings.theme')} <select data-setting="theme">${themes}</select></label>${toggles}<button data-action="export">${t('settings.export')}</button><button data-action="menu">${t('common.back')}</button></div>`;
}

export function renderRules() {
  return `<section class="static-page"><h2>${t('rules.title')}</h2><p>${t('rules.body')}</p><button data-action="menu">${t('common.back')}</button></section>`;
}

export function renderCredits() {
  return `<section class="static-page"><h2>${t('credits.title')}</h2><p>${t('credits.prototype')}</p><p>${t('credits.body')}</p><button data-action="menu">${t('common.back')}</button></section>`;
}
