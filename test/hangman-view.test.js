import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import {
  renderHangmanMenu,
  renderHangmanPlayerDetails,
  renderHangmanPlayers,
  renderHangmanWordEntry,
} from '../src/games/hangman/view.js';

test('renders the same complete menu structure as the other games', () => {
  setLocale('en');
  const html = renderHangmanMenu(true);

  assert.match(html, /class="center menu-page hangman-menu"/);
  assert.match(html, /Resume Game/);
  assert.match(html, /New Game/);
  assert.match(html, /Players &amp; Scores|Players & Scores/);
  assert.match(html, /How to Play/);
  assert.match(html, /Back to Games/);
});

test('renders a complete word-entry title for automatic players', () => {
  setLocale('en');
  const html = renderHangmanWordEntry({ name: '', autoPlayer: 1 });

  assert.match(html, /Player 1, enter a secret word/);
  assert.doesNotMatch(html, /<h2>,/);
  assert.match(html, /class="static-page hangman-entry bottom"/);
  assert.match(html, /class="hangman-confirm" type="submit" disabled/);
  assert.match(html, /data-hangman-reveal/);
  assert.match(html, /aria-label="Press and hold to show word"/);
  assert.match(html, /class="hangman-reveal-icon"/);
  assert.doesNotMatch(html, /cover the screen/i);
});

test('orients a rematch word entry toward player two', () => {
  setLocale('en');
  const html = renderHangmanWordEntry({ name: '', autoPlayer: 2 }, 1);

  assert.match(html, /Player 2, enter a secret word/);
  assert.match(html, /class="static-page hangman-entry top"/);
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
