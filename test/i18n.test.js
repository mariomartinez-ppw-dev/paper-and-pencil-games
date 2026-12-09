import assert from 'node:assert/strict';
import test from 'node:test';

import {
  displayPlayerInitials,
  displayPlayerName,
  formatDate,
  plural,
  resolveLocale,
  setLocale,
  t,
} from '../src/i18n.js';

test('resolves saved and browser languages with an English fallback', () => {
  assert.equal(resolveLocale('es', ['en-US']), 'es');
  assert.equal(resolveLocale('en', ['es-NI']), 'en');
  assert.equal(resolveLocale('auto', ['fr-FR', 'es-NI', 'en-US']), 'es');
  assert.equal(resolveLocale('auto', ['en-GB', 'es-NI']), 'en');
  assert.equal(resolveLocale('auto', ['fr-FR']), 'en');
});

test('translates automatic players without changing user names', () => {
  const automatic = { name: '', autoPlayer: 1 };
  const userNamed = { name: 'Player 1' };

  setLocale('es');
  assert.equal(displayPlayerName(automatic), 'Jugador 1');
  assert.equal(displayPlayerInitials(automatic), 'J1');
  assert.equal(displayPlayerName(userNamed), 'Player 1');
  assert.equal(displayPlayerInitials(userNamed), 'PL');

  setLocale('en');
  assert.equal(displayPlayerName(automatic), 'Player 1');
});

test('localizes messages, plural forms, and dates', () => {
  setLocale('es');
  assert.equal(t('menu.new'), 'Nueva partida');
  assert.equal(t('settings.skipPlayerSetup'), 'Omitir selección de jugadores');
  assert.equal(plural('players.games', 1), '1 partida');
  assert.equal(plural('players.games', 2), '2 partidas');
  assert.match(formatDate('2026-12-03T12:00:00.000Z'), /2026/);

  setLocale('en');
  assert.equal(t('settings.skipPlayerSetup'), 'Skip player setup');
});
