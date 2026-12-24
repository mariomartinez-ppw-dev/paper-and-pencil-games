import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import {
  renderHangmanMenu,
  renderHangmanGame,
  renderHangmanPlayerDetails,
  renderHangmanPlayers,
  renderHangmanWordEntry,
} from '../src/games/hangman/view.js';
import HangmanGame, { hydrateHangmanGame } from '../src/games/hangman/Game.js';

function drawingStrokes(html) {
  return [...html.matchAll(/<path data-hangman-stroke="(\d+)" d="([^"]+)"/g)].map(
    ([, error, path]) => ({ error: Number(error), path }),
  );
}

test('renders the same complete menu structure as the other games', () => {
  setLocale('en');
  const html = renderHangmanMenu(true);

  assert.match(html, /class="center menu-page hangman-menu"/);
  assert.match(html, /Resume game/);
  assert.match(html, /New game/);
  assert.match(html, /Players &amp; Scores|Players & scores/);
  assert.match(html, /How to play/);
  assert.match(html, /Back to games/);
});

test('renders a complete word-entry title for automatic players', () => {
  setLocale('en');
  const html = renderHangmanWordEntry({ name: '', autoPlayer: 1 });

  assert.match(
    html,
    /<header class="hangman-turn-header"><h2 aria-label="Player 1, enter a secret word">P1, enter a secret word<\/h2>/,
  );
  assert.doesNotMatch(html, /<h2>,/);
  assert.match(html, /class="static-page hangman-entry bottom"/);
  assert.match(html, /id="game-options" class="game-options"/);
  assert.match(html, /data-action="open-game-options"/);
  assert.match(html, /class="game-options-trigger compact"[\s\S]*aria-label="Pause game"/);
  assert.match(html, /class="game-options-icon"[^>]*aria-hidden="true"/);
  assert.match(
    html,
    /class="hangman-entry-actions">[\s\S]*class="hangman-confirm"[\s\S]*data-action="open-game-options"/,
  );
  assert.doesNotMatch(html, /hangman-turn-header[\s\S]*open-game-options[\s\S]*<form/);
  assert.match(html, /data-action="hangman-menu">Exit to menu/);
  assert.match(html, /class="hangman-confirm" type="submit" disabled/);
  assert.match(html, /data-hangman-reveal/);
  assert.match(html, /aria-label="Show secret word"/);
  assert.match(html, /id="hangman-word" name="word" type="password"/);
  assert.match(html, /class="hangman-reveal-icon"/);
  assert.match(
    html,
    /<label for="hangman-word">Secret word<\/label><span id="hangman-word-status"[^>]*>3–12 letters<\/span>/,
  );
  assert.match(html, /inputmode="none" aria-describedby="hangman-word-status" readonly/);
  assert.doesNotMatch(html, /cover the screen/i);
});

test('orients a rematch word entry toward player two', () => {
  setLocale('en');
  const html = renderHangmanWordEntry({ name: '', autoPlayer: 2 }, 1);

  assert.match(html, /aria-label="Player 2, enter a secret word">P2, enter a secret word/);
  assert.match(html, /class="static-page hangman-entry top"/);
  assert.match(html, /id="game-options" class="game-options face-top"/);
});

test('localizes the shared Hangman options', () => {
  setLocale('es');
  const html = renderHangmanWordEntry({ name: '', autoPlayer: 1 });

  assert.match(html, /J1, escribe una palabra secreta/);
  assert.match(html, /aria-label="Mostrar palabra secreta"/);
  assert.match(html, /role="status">3–12 letras/);
  assert.match(html, /data-action="hangman-menu">Salir al menú/);
  setLocale('en');
});

test('orients play toward the guesser and renders clean hidden letter slots', () => {
  setLocale('en');
  const players = [
    { name: 'One', autoPlayer: 1 },
    { name: 'Two', autoPlayer: 2 },
  ];
  const topHtml = renderHangmanGame(new HangmanGame('SOL', players, 0));
  const bottomHtml = renderHangmanGame(new HangmanGame('SOL', players, 1));

  assert.match(topHtml, /class="hangman-play-surface top"/);
  assert.match(bottomHtml, /class="hangman-play-surface bottom"/);
  assert.match(topHtml, /id="game-options" class="game-options face-top"/);
  assert.match(bottomHtml, /id="game-options" class="game-options"/);
  assert.match(topHtml, /<h2 aria-label="Player 2, guess the word">P2, guess the word<\/h2>/);
  assert.match(bottomHtml, /<h2 aria-label="Player 1, guess the word">P1, guess the word<\/h2>/);
  assert.match(topHtml, /data-action="open-game-options"/);
  assert.match(topHtml, /class="game-options-trigger compact"/);
  assert.match(topHtml, /data-action="hangman-menu">Exit to menu/);
  assert.match(
    topHtml,
    /class="hangman-guess-summary">[\s\S]*class="hangman-word"[\s\S]*class="hangman-status"/,
  );
  assert.doesNotMatch(topHtml, />_<\/span>/);
  assert.equal(topHtml.match(/aria-label="Hidden letter"><\/span>/g)?.length, 3);
  assert.match(topHtml, /class="hangman-status"[^>]*>3 letters · Mistakes: 0 · Remaining: 8/);
  assert.match(topHtml, /Mistakes: 0 · Remaining: 8/);
});

test('reveals a completed word and renders mirrored result actions over the final board', () => {
  setLocale('en');
  const players = [
    { name: 'One', autoPlayer: 1 },
    { name: 'Two', autoPlayer: 2 },
  ];
  const game = new HangmanGame('SOL', players, 0);
  for (const letter of 'BCDEFGH') game.guess(letter);
  game.guess('J');

  const html = renderHangmanGame(game, true);
  assert.doesNotMatch(html, /data-action="open-game-options"|id="game-options"/);
  assert.match(html, /<span class="hangman-letter" aria-label="S">S<\/span>/);
  assert.equal(html.match(/class="result-scores"/g)?.length, 2);
  assert.doesNotMatch(html, /data-action="replay-open"/);
  assert.match(
    html,
    /class="result-review-actions"><button data-action="view-final-board"[^>]*>View final board<\/button><\/div><div class="result-exit-actions">/,
  );
  assert.equal(html.match(/data-action="view-final-board"/g)?.length, 2);
  assert.equal(html.match(/data-action="hangman-rematch"/g)?.length, 2);
  assert.match(html, /Mistakes[\s\S]*8\/8/);
  assert.match(html, /class="hangman-loss-eyes"/);
  assert.match(html, /class="hangman-loss-mouth"/);
  assert.ok(html.indexOf('hangman-loss-eyes') < html.indexOf('hangman-loss-mouth'));
  assert.equal(drawingStrokes(html).filter(({ error }) => error === 8).length, 7);
  assert.match(
    html,
    /class="hangman-keyboard"[\s\S]*class="result-summary hangman-result-summary"[\s\S]*Show result/,
  );
  assert.equal(html.match(/data-action="show-result"/g)?.length, 1);
  assert.match(html, /Rematch/);
  assert.doesNotMatch(html, /Another round/);
});

test('uses stable pencil paths and groups the new strokes by error', () => {
  const game = new HangmanGame('SOL', [{ name: 'One' }, { name: 'Two' }]);
  for (const letter of 'BCD') game.guess(letter);
  const html = renderHangmanGame(game);
  const strokes = drawingStrokes(html);

  assert.deepEqual(
    strokes.map(({ error }) => error),
    [1, 2, 2, 2, 3],
  );
  assert.match(html, /class="hangman-drawing"[^>]*stroke-linecap="round"/);
  assert.match(strokes[0].path, /^M48 188Q.+ 200 188$/);
  assert.match(strokes.at(-1).path, /^M180 .+Z$/);
  assert.deepEqual(drawingStrokes(renderHangmanGame(hydrateHangmanGame(game))), strokes);

  game.guess('S');
  assert.deepEqual(drawingStrokes(renderHangmanGame(game)), strokes);
  for (const letter of 'EFGHJ') game.guess(letter);
  const settled = renderHangmanGame(game, true);
  assert.deepEqual(
    drawingStrokes(settled)
      .filter(({ error }) => error <= 3)
      .sort((a, b) => a.error - b.error),
    strokes,
  );
  assert.match(settled, /class="hangman-loss-head">/);
  assert.doesNotMatch(settled, /visibility:hidden/);

  const drawingLoss = renderHangmanGame(game, false, undefined, 8);
  assert.match(drawingLoss, /class="hangman-loss-head" data-hangman-head-upright>/);
  const concealed = [
    ...drawingLoss.matchAll(/data-hangman-stroke="(\d+)" d="[^"]+" style="visibility:hidden"/g),
  ];
  assert.deepEqual(
    concealed.map(([, error]) => error),
    Array(7).fill('8'),
  );
});

test('does not render the loss expression after guessing the word', () => {
  setLocale('en');
  const game = new HangmanGame(
    'SOL',
    [
      { name: 'One', autoPlayer: 1 },
      { name: 'Two', autoPlayer: 2 },
    ],
    0,
  );
  for (const letter of 'SOL') game.guess(letter);

  const html = renderHangmanGame(game, true);
  assert.doesNotMatch(html, /hangman-loss-(?:head|face|eyes|mouth)/);
});

test('renders a legacy completed loss against its original six-error limit', () => {
  setLocale('en');
  const game = hydrateHangmanGame({
    word: 'SOL',
    players: [
      { name: 'One', autoPlayer: 1 },
      { name: 'Two', autoPlayer: 2 },
    ],
    proposer: 0,
    guesser: 1,
    guessed: ['B', 'C', 'D', 'E', 'F', 'G'],
    errors: 6,
    done: true,
    winner: 0,
    turn: 1,
  });

  const html = renderHangmanGame(game, true);
  assert.match(html, /Mistakes: 6 · Remaining: 0/);
  assert.match(html, /Mistakes[\s\S]*6\/6/);
  const strokes = drawingStrokes(html);
  assert.equal(strokes.filter(({ error }) => error === 1).length, 4);
  const last = strokes.filter(({ error }) => error === 6);
  assert.equal(last.length, 8);
  assert.match(last[0].path, /^M180 146Q.+ 154 182$/);
  assert.match(last[1].path, /^M180 146Q.+ 206 182$/);
  assert.doesNotMatch(html, /6\/8/);
});

test('renders Hangman scores without exposing secret words', () => {
  setLocale('en');
  const players = [
    { id: 'one', name: 'One' },
    { id: 'two', name: 'Two' },
  ];
  const store = {
    players,
    games: {
      hangman: {
        history: [
          {
            date: '2026-01-01T00:00:00.000Z',
            players,
            winnerId: 'one',
            proposerId: 'two',
            errors: 2,
            wordLength: 5,
          },
        ],
      },
    },
  };

  assert.match(renderHangmanPlayers(store), /One/);
  const details = renderHangmanPlayerDetails(store, 'one');
  assert.match(details, /5 letters · 2 mistakes/);
  assert.doesNotMatch(details, /secret|word was/i);
});
