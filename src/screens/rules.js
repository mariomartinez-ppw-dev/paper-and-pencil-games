import { t } from '../i18n.js';
import { escapeHtml } from '../utils.js';

export function renderIllustratedRules({ objective, steps, menuAction, className }) {
  const cards = steps
    .map(
      ({ title, body, illustration }) =>
        `<article class="rules-step"><div class="rules-illustration">${illustration}</div><div class="rules-copy"><h3>${escapeHtml(title)}</h3><p>${escapeHtml(body)}</p></div></article>`,
    )
    .join('');
  return `<section class="static-page rules-page${className ? ` ${className}` : ''}"><header><h2>${t('menu.rules')}</h2><p class="rules-tagline">${escapeHtml(objective)}</p></header><div class="rules-steps">${cards}</div><button data-action="${menuAction}">${t('common.back')}</button></section>`;
}
