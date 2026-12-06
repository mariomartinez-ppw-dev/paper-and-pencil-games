import assert from 'node:assert/strict';
import test from 'node:test';

import HexGame from '../src/games/hex/Game.js';
import { renderHexBoard, renderHexGame, renderHexRules } from '../src/games/hex/view.js';
import { setLocale } from '../src/i18n.js';

const players = [
  { id: 'one', name: 'One', color: '#ff004d' },
  { id: 'two', name: 'Two', color: '#29adff' },
];

test('renders a complete keyboard-operable board with colored borders', () => {
  const game = new HexGame(7, players, () => 0);
  const html = renderHexBoard(game);
  assert.equal((html.match(/data-hex-cell=/g) ?? []).length, 49);
  assert.match(html, /tabindex="0" role="button" data-hex-cell="0"/);
  assert.match(html, /stroke="#ff004d"/i);
  assert.match(html, /stroke="#29adff"/i);
});

test('renders the swap decision once and highlights the winning path', () => {
  const game = new HexGame(7, players, () => 0);
  game.play(0);
  let html = renderHexGame(game, { sound: true, ambient: false });
  assert.match(html, /data-action="hex-swap"/);
  assert.match(html, /data-action="hex-keep"/);

  game.decideSwap('keep');
  game.board = [0, 0, 0, 0, 0, 0, 0, ...Array(42).fill(null)];
  game.done = true;
  game.winner = 0;
  game.winningPath = [0, 1, 2, 3, 4, 5, 6];
  html = renderHexBoard(game);
  assert.equal((html.match(/winning/g) ?? []).length, 7);
  assert.doesNotMatch(html, /data-hex-cell=/);
});

test('keeps Hex rules equivalent in English and Spanish', () => {
  setLocale('en');
  assert.match(renderHexRules(), /Hex is a connection game/);
  assert.equal((renderHexRules().match(/class="rules-step"/g) ?? []).length, 4);
  setLocale('es');
  assert.match(renderHexRules(), /Hex es un juego de conexión/);
  assert.match(renderHexRules(), /Intercambia|intercambiar/i);
  setLocale('en');
});
