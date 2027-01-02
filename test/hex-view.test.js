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
  assert.equal((html.match(/class="hex-border"/g) ?? []).length, 4);
  assert.match(html, /stroke="#ff004d"/i);
  assert.match(html, /stroke="#29adff"/i);
  assert.doesNotMatch(html, /class="hex-stone"/);
});

test('uses point-top cells, edge-following borders, and inset stones', () => {
  const game = new HexGame(7, players, () => 0);
  game.board[0] = 0;
  game.lastMove = 0;
  const html = renderHexBoard(game);

  assert.match(html, /points="40\.5,18\.0 63\.0,31\.0 63\.0,57\.0/);
  assert.match(html, /class="hex-stone"[^>]+r="15\.9"[^>]+fill="#ff004d"/i);
  assert.match(html, /class="hex-cell occupied last"/);
});

test('makes the first stone directly swappable and highlights the winning path', () => {
  const game = new HexGame(7, players, () => 0);
  game.play(0);
  let html = renderHexGame(game, { sound: true, ambient: false });
  assert.doesNotMatch(html, /class="hex-swap"|data-action="hex-(?:swap|keep)"/);
  assert.match(html, /class="hex-cell occupied last swappable"/);
  assert.match(html, /class="hex-swap-indicator" aria-hidden="true"/);
  assert.match(html, /role="button" data-hex-cell="0"/);
  assert.equal((html.match(/data-hex-cell=/g) ?? []).length, 49);

  game.decideSwap('keep');
  game.board = [0, 0, 0, 0, 0, 0, 0, ...Array(42).fill(null)];
  game.done = true;
  game.winner = 0;
  game.winningPath = [0, 1, 2, 3, 4, 5, 6];
  game.lastMove = 3;
  html = renderHexBoard(game);
  assert.doesNotMatch(html, /class="hex-swap-indicator"/);
  assert.equal((html.match(/class="hex-space winning-space"/g) ?? []).length, 7);
  assert.match(html, /class="hex-board has-winning-path"/);
  assert.match(html, /--hex-winning-delay:0ms/);
  assert.equal((html.match(/--hex-winning-delay:480ms/g) ?? []).length, 2);
  assert.doesNotMatch(html, /data-hex-cell=/);
});

test('keeps Hex rules equivalent in English and Spanish', () => {
  setLocale('en');
  const english = renderHexRules();
  assert.match(english, /Connect your sides before your rival!/);
  assert.match(english, /Tap the first stone to take it and swap sides, or play elsewhere/);
  assert.equal((english.match(/class="rules-step"/g) ?? []).length, 4);
  assert.match(english, /class="hex-rule-diagram place"/);
  assert.match(english, /<h3>4\. Swap rule<\/h3>/);
  const connectDiagram = english.match(
    /<svg class="hex-rule-diagram connect"[^>]*>(.*?)<\/svg>/,
  )[1];
  assert.equal((connectDiagram.match(/class="hex-rule-stone blue"/g) ?? []).length, 3);
  assert.equal(
    connectDiagram.match(/class="rabbit-grid hex-rule-cells" d="([^"]+)"/)[1].split('M').length - 1,
    16,
  );
  const winningDiagram = english.match(/<svg class="hex-rule-diagram path"[^>]*>(.*?)<\/svg>/)[1];
  assert.equal(
    winningDiagram.match(/class="rabbit-grid hex-rule-cells" d="([^"]+)"/)[1].split('M').length - 1,
    16,
  );
  assert.equal((winningDiagram.match(/class="hex-rule-stone red"/g) ?? []).length, 3);
  assert.match(
    winningDiagram,
    /class="hex-rule-trace" d="M[^ML]+(?:L[^ML]+){4}" mask="url\(#hex-rules-trace-mask\)"/,
  );
  assert.match(english, /--hex-rule-red:#FF004D;--hex-rule-blue:#29ADFF/);
  for (const color of ['red', 'blue']) {
    assert.equal(
      (winningDiagram.match(new RegExp(`class="hex-rule-board-border ${color}"`, 'g')) ?? [])
        .length,
      2,
    );
  }
  setLocale('es');
  assert.match(renderHexRules(), /¡Conecta tus lados antes que tu rival!/);
  assert.match(renderHexRules(), /Toca la primera ficha para tomarla y cambiar de lado/);
  setLocale('en');
});
