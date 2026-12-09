import assert from 'node:assert/strict';
import test from 'node:test';

import { setLocale } from '../src/i18n.js';
import {
  renderBoardSetup,
  renderPlayerSetup,
  renderSproutsSpotSetup,
} from '../src/screens/setup.js';

const draft = [
  { name: 'Player 1', color: '#ff004d' },
  { name: 'Player 2', color: '#29adff' },
];

test('keeps player one setup upright without a handoff message', () => {
  const html = renderPlayerSetup(draft, 0);

  assert.match(html, /class="setup-content"/);
  assert.match(html, /class="setup-actions"/);
  assert.match(html, /data-action="continue" data-i="0"/);
  assert.match(html, /data-action="menu">Back/);
  assert.doesNotMatch(html, /Pass the phone/);
});

test('allows a game-specific destination from the first player setup', () => {
  const html = renderPlayerSetup(draft, 0, 'tic-tac-toe-menu');

  assert.match(html, /data-action="tic-tac-toe-menu">Back/);
  assert.doesNotMatch(html, /data-action="menu">Back/);
});

test('asks for the phone to be passed before player two setup', () => {
  const html = renderPlayerSetup(draft, 1);

  assert.match(html, /Pass the phone to Player 2/);
  assert.match(html, /data-action="continue" data-i="1"/);
  assert.match(html, /data-action="backsetup">Back/);
  assert.ok(html.indexOf('setup-content') < html.indexOf('setup-actions'));
});

test('leaves player two in control of board size selection', () => {
  const html = renderBoardSetup();

  assert.match(html, /class="setup board-setup"/);
  assert.match(html, /<span class="note">Player 2<\/span>/);
  assert.match(html, /data-size="4">Quick Game · 9 points<\/button>/);
  assert.match(html, /data-size="5">Classic Game · 16 points<\/button>/);
  assert.doesNotMatch(html, /boxes/);
  assert.match(html, /class="setup-actions"><button data-action="backsize"/);
});

test('hides the player two label when player setup is skipped', () => {
  const dotsHtml = renderBoardSetup({ showPlayerLabel: false });
  const hexHtml = renderBoardSetup({ game: 'hex', showPlayerLabel: false });
  const sproutsHtml = renderSproutsSpotSetup({ showPlayerLabel: false });

  assert.doesNotMatch(dotsHtml, /<span class="note">Player 2<\/span>/);
  assert.doesNotMatch(hexHtml, /<span class="note">Player 2<\/span>/);
  assert.doesNotMatch(sproutsHtml, /<span class="note">Player 2<\/span>/);
  assert.match(dotsHtml, /Choose a page/);
  assert.match(hexHtml, /Choose a board/);
  assert.match(sproutsHtml, /Choose the starting spots/);
});

test('renders Hex board sizes and returns to player two without losing the draft', () => {
  const html = renderBoardSetup({ game: 'hex' });
  assert.match(html, /Choose a board/);
  assert.match(html, /data-hex-size="7">Quick Game · 7×7/);
  assert.match(html, /data-hex-size="9">Classic Game · 9×9/);
  assert.match(html, /data-action="hex-backsize"/);
});

test('offers two safe Sprouts starting configurations', () => {
  const html = renderSproutsSpotSetup();
  assert.match(html, /Choose the starting spots/);
  assert.match(html, /data-sprouts-spots="2">Quick Game · 2 spots/);
  assert.match(html, /data-sprouts-spots="3">Classic Game · 3 spots/);
  assert.match(html, /randomly in safe areas/);
  assert.match(html, /data-action="sprouts-backspots"/);
});

test('renders localized automatic player labels while preserving user input', () => {
  setLocale('es');
  const html = renderPlayerSetup(
    [
      { name: '', autoPlayer: 1, color: '#ff004d' },
      { name: 'Player 2', color: '#29adff' },
    ],
    1,
  );

  assert.match(html, /Pasa el teléfono al Jugador 2/);
  assert.match(html, /value="Player 2"/);
  assert.match(html, /aria-label="Rojo"/);

  setLocale('en');
});
