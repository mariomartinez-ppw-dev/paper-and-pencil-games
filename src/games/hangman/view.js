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
import { renderGameMenu } from '../../screens/menu.js';
import { gameIds } from '../registry.js';
import { hangmanPlayerStats, rankedHangmanPlayers } from '../../state/app-store.js';
import { escapeHtml } from '../../utils.js';
import { hangmanErrorLimit, maxErrors, normalizeLetter } from './Game.js';

const alphabet = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');
function renderHangmanTurnHeader(player, messageKey) {
  const playerName = escapeHtml(displayPlayerName(player));
  const playerInitials = escapeHtml(displayPlayerInitials(player));
  return `<header class="hangman-turn-header"><h2 aria-label="${t(messageKey, { player: playerName })}">${t(messageKey, { player: playerInitials })}</h2></header>`;
}

export function renderHangmanMenu(active, settings) {
  return renderGameMenu(gameIds.hangman, active, settings);
}

export function renderHangmanRules() {
  const wordCenters = [12, 34, 56, 78, 100];
  const slots = (centers, y, halfWidth) =>
    `<path d="${centers.map((x) => `M${x - halfWidth} ${y}h${2 * halfWidth}`).join(' ')}"/>`;
  const steps = [
    {
      key: 'word',
      diagram: `<g class="rules-stroke pending">${slots(wordCenters, 46, 7)}</g>`,
    },
    {
      key: 'guess',
      diagram: `<g class="rules-stroke pending">${slots([9, 21, 33, 45, 57], 39, 4)}</g><text class="hangman-rule-letter" x="33" y="32">A</text><g class="hangman-rule-correct-key"><rect class="rules-stroke" x="5" y="50" width="24" height="26" rx="3"/><text class="hangman-rule-letter" x="17" y="69">A</text></g><rect class="rules-stroke" x="34" y="50" width="24" height="26" rx="3"/><text class="hangman-rule-letter hangman-missed-key" x="46" y="69">M</text><path class="rules-stroke" d="M71 76H106M77 76V17H98V30"/><circle class="rules-stroke accent" cx="98" cy="38" r="8"/>`,
    },
    {
      key: 'win',
      diagram: `<g class="rules-stroke">${slots(wordCenters, 67, 7)}<path d="M47 32l6 6 12-14"/></g><text class="hangman-rule-letter" x="${wordCenters.join(' ')}" y="60">PIANO</text>`,
    },
  ];
  const content = steps
    .map(
      ({ key, diagram }, index) =>
        `<article class="rules-step"><div class="rules-illustration"><svg class="rules-diagram" viewBox="0 0 112 92" aria-hidden="true" focusable="false">${diagram}</svg></div><div class="rules-copy"><h3><span>${index + 1}.</span> ${t(`hangman.rules.${key}.title`)}</h3><p>${t(`hangman.rules.${key}.body`, { limit: formatNumber(maxErrors) })}</p></div></article>`,
    )
    .join('');
  return `<section class="static-page rules-page hangman-rules-page"><header><h2>${t('menu.rules')}</h2><p class="rules-tagline">${t('hangman.rules.tagline')}</p></header><div class="rules-steps">${content}</div><button data-action="hangman-menu">${t('common.back')}</button></section>`;
}

export function renderHangmanWordEntry(proposer, proposerIndex = 0, settings) {
  const keys = alphabet
    .map((letter) => `<button type="button" data-hangman-key="${letter}">${letter}</button>`)
    .join('');
  const visibilityIcon = `<svg class="hangman-reveal-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.75"/><path class="hangman-reveal-slash" d="m4 4 16 16"/></svg>`;
  const orientation = proposerIndex === 1 ? ' top' : ' bottom';
  const header = renderHangmanTurnHeader(proposer, 'hangman.enterTitle', false);
  const options = renderGameOptionsDialog(settings, {
    gameId: gameIds.hangman,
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

export function renderHangmanGame(game, gameOver = false, settings) {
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
      return `<button type="button" data-hangman-letter="${letter}"${disabled ? ' disabled' : ''} aria-label="${t('hangman.guessLetter', { letter })}">${letter}</button>`;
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
        gameId: gameIds.hangman,
        faceTop: game.guesser === 1,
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
