import { t, displayPlayerName } from '../../i18n.js';
import { escapeHtml } from '../../utils.js';
import { maxErrors, normalizeLetter } from './Game.js';

const alphabet = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');

export function renderHangmanMenu(active) {
  return `<section class="static-page hangman-menu"><h1>${t('hangman.title')}</h1><p>${t('hangman.tagline')}</p><button data-action="hangman-new">${t('hangman.play')}</button>${active ? `<button data-action="hangman-resume">${t('menu.resume')}</button>` : ''}<button data-action="hangman-rules">${t('hangman.rules.title')}</button><button data-action="catalog">${t('common.back')}</button></section>`;
}

export function renderHangmanRules() {
  return `<section class="static-page"><h2>${t('hangman.rules.title')}</h2><p>${t('hangman.rules.body')}</p><button data-action="hangman-menu">${t('common.back')}</button></section>`;
}

export function renderHangmanWordEntry(proposer) {
  const keys = alphabet
    .map((letter) => `<button type="button" data-hangman-key="${letter}">${letter}</button>`)
    .join('');
  return `<section class="static-page hangman-entry"><h2>${t('hangman.enterTitle', { player: escapeHtml(displayPlayerName(proposer)) })}</h2><p>${t('hangman.coverHint')}</p><form data-form="hangman-word"><label for="hangman-word">${t('hangman.wordLabel')}</label><input id="hangman-word" name="word" type="password" maxlength="12" autocomplete="off" readonly required><div class="hangman-keyboard" role="group" aria-label="${t('hangman.keyboard')}">${keys}<button type="button" data-hangman-key="backspace" aria-label="${t('hangman.backspace')}">⌫</button></div><button type="submit">${t('hangman.confirm')}</button></form></section>`;
}

export function renderHangmanGame(game) {
  const guesser = escapeHtml(displayPlayerName(game.players[game.guesser]));
  const chars = [...game.word]
    .map((character) => {
      const shown = game.guessed.includes(normalizeLetter(character));
      return `<span class="hangman-letter" aria-label="${shown ? escapeHtml(character) : t('hangman.hiddenLetter')}">${shown ? escapeHtml(character) : '_'}</span>`;
    })
    .join('');
  const keys = alphabet
    .map((letter) => {
      const disabled = game.guessed.includes(letter) || game.done;
      return `<button type="button" data-hangman-letter="${letter}" ${disabled ? 'disabled' : ''} aria-label="${t('hangman.guessLetter', { letter })}">${letter}</button>`;
    })
    .join('');
  const parts = [
    '<path d="M24 94h76M42 94V12h48v12"/>',
    '<circle cx="90" cy="38" r="12"/>',
    '<path d="M90 50v23"/>',
    '<path d="M90 56 76 68"/>',
    '<path d="m90 56 14 12"/>',
    '<path d="m90 73-13 18m13-18 13 18"/>',
  ]
    .slice(0, game.errors)
    .join('');
  return `<section class="static-page hangman-game"><h2>${t('hangman.guesserTurn', { player: guesser })}</h2><svg class="hangman-drawing" viewBox="0 0 120 108" role="img" aria-label="${t('hangman.errors', { count: game.errors, remaining: maxErrors - game.errors })}"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${parts}</g></svg><p class="hangman-word" aria-label="${t('hangman.wordProgress')}">${chars}</p><p aria-live="polite">${t('hangman.errors', { count: game.errors, remaining: maxErrors - game.errors })}</p><div class="hangman-keyboard" role="group" aria-label="${t('hangman.keyboard')}">${keys}</div></section>`;
}

export function renderHangmanResult(game) {
  const winner = escapeHtml(displayPlayerName(game.players[game.winner]));
  return `<section class="static-page hangman-result"><h2>${t('hangman.winner', { player: winner })}</h2><p>${t('hangman.answer', { word: escapeHtml(game.word) })}</p><button data-action="hangman-rematch">${t('game.rematch')}</button><button data-action="hangman-menu">${t('common.back')}</button></section>`;
}
