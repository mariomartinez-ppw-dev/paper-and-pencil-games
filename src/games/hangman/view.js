import {
  displayPlayerInitials,
  displayPlayerName,
  formatDate,
  formatNumber,
  getLocale,
  plural,
  t,
} from '../../i18n.js';
import { renderGameOptionsDialog, renderGameOptionsTrigger } from '../../game/view.js';
import { renderResultDialog } from '../../game/shared-view.js';
import { renderPaperDetails } from '../../screens/menu.js';
import { hangmanPlayerStats, rankedHangmanPlayers } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';
import { hangmanErrorLimit, normalizeLetter } from './Game.js';

const alphabet = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');
const defaultSettings = { hangmanKeySound: true, ambient: false };
export const hangmanOptions = {
  menuLabelKey: 'hangman.menu',
  menuAction: 'hangman-menu',
  soundLabelKey: 'hangman.keySound',
  soundSetting: 'hangmanKeySound',
  ambientLabelKey: 'hangman.classroom',
};

function renderHangmanTurnHeader(player, messageKey) {
  const playerName = escapeHtml(displayPlayerName(player));
  const playerInitials = escapeHtml(displayPlayerInitials(player));
  return `<header class="hangman-turn-header"><h2 aria-label="${t(messageKey, { player: playerName })}">${t(messageKey, { player: playerInitials })}</h2></header>`;
}

export function renderHangmanMenu(active, settings = defaultSettings) {
  const options = renderGameOptionsDialog(settings, {
    ...hangmanOptions,
    showHangmanEffects: true,
    soundOnly: true,
  });
  return `<div class="center menu-page hangman-menu">${renderPaperDetails()}<h1>${t('hangman.title')}</h1><p class="note">${t('catalog.hangman.description')}</p><div class="menu">${active ? `<button data-action="hangman-resume">${t('menu.resume')}</button>` : ''}<button data-action="hangman-new">${t('menu.new')}</button><button data-action="open-game-options" aria-haspopup="dialog" aria-controls="game-options">${t('game.options')}</button><button data-action="hangman-players">${t('menu.players')}</button><button data-action="hangman-rules">${t('menu.rules')}</button><button data-action="catalog">${t('menu.catalog')}</button></div></div>${options}`;
}

export function renderHangmanRules() {
  return `<section class="static-page"><h2>${t('hangman.rules.title')}</h2><p>${t('hangman.rules.body')}</p><button data-action="hangman-menu">${t('common.back')}</button></section>`;
}

export function renderHangmanWordEntry(proposer, proposerIndex = 0, settings = defaultSettings) {
  const keys = alphabet
    .map((letter) => `<button type="button" data-hangman-key="${letter}">${letter}</button>`)
    .join('');
  const visibilityIcon = `<svg class="hangman-reveal-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.75"/><path class="hangman-reveal-slash" d="m4 4 16 16"/></svg>`;
  const orientation = proposerIndex === 1 ? ' top' : ' bottom';
  const header = renderHangmanTurnHeader(proposer, 'hangman.enterTitle', false);
  const options = renderGameOptionsDialog(settings, {
    ...hangmanOptions,
    faceTop: proposerIndex === 1,
  });
  return `<section class="static-page hangman-entry${orientation}">${header}<form data-form="hangman-word" novalidate><div class="hangman-entry-content"><label for="hangman-word">${t('hangman.wordLabel')}</label><div class="hangman-secret-field"><input id="hangman-word" name="word" type="password" maxlength="12" autocomplete="off" aria-describedby="hangman-word-error" readonly required><button class="hangman-reveal" type="button" data-hangman-reveal aria-label="${t('hangman.revealHold')}" aria-controls="hangman-word" aria-pressed="false">${visibilityIcon}</button></div><p id="hangman-word-error" class="hangman-word-error" role="status" aria-live="polite"></p><div class="hangman-keyboard" role="group" aria-label="${t('hangman.keyboard')}">${keys}<button type="button" data-hangman-key="backspace" aria-label="${t('hangman.backspace')}">⌫</button></div></div><div class="hangman-entry-actions"><button class="hangman-confirm" type="submit" disabled>${t('hangman.confirm')}</button>${renderGameOptionsTrigger({ compact: true })}</div></form></section>${options}`;
}

function renderResult(game) {
  const errorLimit = hangmanErrorLimit(game);
  const faces = [1, 0].map((index) => ({
    index,
    resultKey: game.winner === index ? 'win' : 'loss',
    scores: [
      { label: t('hangman.result.word'), value: escapeHtml(game.word) },
      {
        label: t('hangman.result.errors'),
        value: `${formatNumber(game.errors)}/${formatNumber(errorLimit)}`,
      },
    ],
    actions: [
      { action: 'view-final-board', label: t('game.viewFinalBoard') },
      { action: 'hangman-rematch', label: t('game.rematch') },
      { action: 'hangman-menu', label: t('common.menu') },
    ],
    dataAttribute: ' data-hangman-result',
  }));
  return renderResultDialog(faces);
}

export function renderHangmanGame(game, gameOver = false, settings = defaultSettings) {
  const guesserPlayer = game.players[game.guesser];
  const orientation = game.guesser === 1 ? ' top' : ' bottom';
  const errorLimit = hangmanErrorLimit(game);
  const chars = [...game.word]
    .map((character) => {
      const shown = game.done || game.guessed.includes(normalizeLetter(character));
      return `<span class="hangman-letter" aria-label="${shown ? escapeHtml(character) : t('hangman.hiddenLetter')}">${shown ? escapeHtml(character) : ''}</span>`;
    })
    .join('');
  const keys = alphabet
    .map((letter) => {
      const disabled = game.guessed.includes(letter) || game.done;
      return `<button type="button" data-hangman-letter="${letter}" ${disabled ? 'disabled' : ''} aria-label="${t('hangman.guessLetter', { letter })}">${letter}</button>`;
    })
    .join('');
  const lost = game.done && game.winner === game.proposer;
  const head = `<circle${lost ? ' class="hangman-loss-head"' : ''} cx="90" cy="38" r="12"/>`;
  const parts = (
    errorLimit === 6
      ? [
          '<path d="M24 94h76M42 94V12h48v12"/>',
          head,
          '<path d="M90 50v23"/>',
          '<path d="M90 56 76 68"/>',
          '<path d="m90 56 14 12"/>',
          '<path d="m90 73-13 18m13-18 13 18"/>',
        ]
      : [
          '<path d="M24 94h76"/>',
          '<path d="M42 94V12h48v12"/>',
          head,
          '<path d="M90 50v23"/>',
          '<path d="M90 56 76 68"/>',
          '<path d="m90 56 14 12"/>',
          '<path d="m90 73-13 18"/>',
          '<path d="m90 73 13 18"/>',
        ]
  )
    .slice(0, game.errors)
    .join('');
  const lossFace = lost
    ? '<g class="hangman-loss-face" stroke-width="1.8"><g class="hangman-loss-eyes"><path d="m84 34 4 4m0-4-4 4"/><path d="m92 34 4 4m0-4-4 4"/></g><g class="hangman-loss-mouth"><path d="M85 43q5 4 10 0"/><path d="M88 46v4q2 3 4 0v-4"/></g></g>'
    : '';
  const remaining = Math.max(0, errorLimit - game.errors);
  const resultControl = gameOver
    ? `<button class="result-summary hangman-result-summary" data-action="show-result" data-i="${game.guesser}" aria-haspopup="dialog" aria-controls="game-result">${t('game.showResult')}</button>`
    : '';
  const header = renderHangmanTurnHeader(guesserPlayer, 'hangman.guesserTurn');
  const options = gameOver
    ? ''
    : renderGameOptionsDialog(settings, {
        ...hangmanOptions,
        faceTop: game.guesser === 1,
        showHangmanEffects: true,
      });
  const playOptions = gameOver ? '' : renderGameOptionsTrigger({ compact: true });
  return `<section class="static-page hangman-game"><div class="hangman-play-surface${orientation}${gameOver ? ' game-over' : ''}">${header}<svg class="hangman-drawing" viewBox="12 4 104 100" role="img" aria-label="${t('hangman.errors', { count: game.errors, remaining })}"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${parts}${lossFace}</g></svg><div class="hangman-guess-summary"><p class="hangman-word" aria-label="${t('hangman.wordProgress')}">${chars}</p><p class="hangman-status" aria-live="polite">${t('hangman.letterCount', { count: [...game.word].length })} · ${t('hangman.errors', { count: game.errors, remaining })}</p></div><div class="hangman-keyboard" role="group" aria-label="${t('hangman.keyboard')}">${keys}${playOptions}</div>${resultControl}</div>${gameOver ? renderResult(game) : ''}</section>${options}`;
}

export function renderHangmanPlayers(store) {
  const ranked = rankedHangmanPlayers(store, getLocale());
  const content = ranked.length
    ? ranked
        .map(
          ({ player, stats }) =>
            `<button data-hangman-player="${escapeHtml(player.id)}">${escapeHtml(displayPlayerName(player))}<br><small>${plural('players.wins', stats.wins)} · ${plural('players.games', stats.rows.length)}</small></button>`,
        )
        .join('')
    : `<p>${t('players.empty')}</p>`;
  return `<h2>${t('players.title')}</h2><div class="history">${content}</div><button data-action="hangman-menu">${t('common.back')}</button>`;
}

export function renderHangmanPlayerDetails(store, id) {
  const player = store.players.find((candidate) => candidate.id === id);
  if (!player) return null;
  const stats = hangmanPlayerStats(store, id);
  const rows = stats.rows
    .slice()
    .reverse()
    .map((entry) => {
      const opponent = entry.players.find((candidate) => candidate.id !== id);
      const result = entry.winnerId === id ? 'win' : 'loss';
      return `<article>${escapeHtml(displayPlayerName(opponent))} · ${t(`players.result.${result}`)}<br><small>${formatDate(entry.date)} · ${t('hangman.history.round', { length: formatNumber(entry.wordLength), errors: formatNumber(entry.errors) })}</small></article>`;
    })
    .join('');
  const rate = stats.rows.length ? Math.round((stats.wins / stats.rows.length) * 100) : 0;
  return `<h2>${escapeHtml(displayPlayerName(player))}</h2><p>${plural('players.wins', stats.wins)} · ${plural('players.losses', stats.losses)}<br>${t('players.winRate', { value: formatNumber(rate) })}</p><div class="history">${rows}</div><button data-action="hangman-players">${t('common.back')}</button>`;
}
