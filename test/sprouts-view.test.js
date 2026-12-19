import assert from 'node:assert/strict';
import test from 'node:test';

import SproutsGame from '../src/games/sprouts/Game.js';
import {
  renderSproutsGame,
  renderSproutsMenu,
  renderSproutsRules,
} from '../src/games/sprouts/view.js';
import { setLocale } from '../src/i18n.js';

const players = [
  { id: 'one', name: '<One>', color: '#FF004D' },
  { id: 'two', name: 'Two', color: '#29ADFF' },
];

test('renders the saved starting spots without drawing controls', () => {
  setLocale('en');
  const game = new SproutsGame(3, players, () => 0.5);
  const html = renderSproutsGame(game, { sound: true, ambient: false });

  assert.match(html, /&lt;One&gt;/);
  assert.match(html, /Sprouts board with 3 starting spots/);
  assert.equal((html.match(/class="sprouts-spot"/g) ?? []).length, 3);
  assert.equal((html.match(/class="sprouts-spot-count"[^>]*>3</g) ?? []).length, 3);
  const board = html.match(/<svg class="sprouts-board"[\s\S]+?<\/svg>/)?.[0];
  assert.ok(board);
  assert.doesNotMatch(board, /sprouts-spot-sketch|stroke=/);
  assert.equal(
    new Set([...html.matchAll(/class="sprouts-spot" d="([^"]+)/g)].map((match) => match[1])).size,
    3,
  );
  assert.doesNotMatch(html, /Board ready|sprouts-ready/);
  assert.match(html, /data-action="open-game-options"/);
  assert.doesNotMatch(html, /data-edge|data-cell|tabindex="0" role="button"/);
  assert.equal((html.match(/class="sprouts-spot-hit/g) ?? []).length, 3);
  assert.match(html, /data-sprouts-spot="0"/);
  assert.match(html, /aria-pressed="false"/);
});

test('renders played curves, independent spot controls, and final result actions', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.hasLegalMove = () => false;
  game.play(0, 1);
  const html = renderSproutsGame(game, { sound: true, ambient: false }, new Set(), true);

  assert.match(html, /class="sprouts-curve last"/);
  assert.deepEqual(
    [...html.matchAll(/class="sprouts-spot-count"[^>]*>(\d)</g)].map(([, count]) => count),
    ['2', '2', '1'],
  );
  assert.equal((html.match(/class="sprouts-spot"/g) ?? []).length, 3);
  assert.equal((html.match(/class="sprouts-spot-hit/g) ?? []).length, 3);
  assert.match(html, /data-action="sprouts-rematch"/);
  assert.match(html, /data-action="view-final-board"/);
  assert.match(html, /data-action="replay-open"/);
  assert.doesNotMatch(html, /open-game-options/);
});

test('marks only spots that have used all three connections', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  game.spot(0).degree = 3;
  game.spot(1).degree = 2;
  const html = renderSproutsGame(game, { sound: true, ambient: false });

  assert.equal((html.match(/class="sprouts-spot-marker exhausted"/g) ?? []).length, 1);
  assert.match(html, /class="sprouts-spot-marker exhausted" transform="translate\(300 350\)"/);
  assert.match(html, /class="sprouts-spot-count" x="300" y="308">0</);
  assert.match(html, /data-sprouts-spot="0"[^>]+disabled/);
  assert.doesNotMatch(html, /data-sprouts-spot="1"[^>]+disabled/);
  assert.doesNotMatch(html, /already full|ya está completo/);
});

test('moves counts away from vertical curves and paints the curves above the counts', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  assert.ok(game.play(0, 1, [game.spot(0), { x: 300, y: 200 }, { x: 700, y: 200 }, game.spot(1)]));
  const html = renderSproutsGame(game);

  assert.match(html, /class="sprouts-spot-count" x="330" y="320">2</);
  assert.match(html, /class="sprouts-spot-count" x="730" y="320">2</);
  assert.ok(html.lastIndexOf('class="sprouts-spot-count"') < html.indexOf('class="sprouts-curve'));
});

test('renders compact interaction guidance and rejection feedback', () => {
  setLocale('es');
  const game = new SproutsGame(2, players, () => 0.5);
  const ready = renderSproutsGame(game, { sound: true, ambient: false });
  const rejected = renderSproutsGame(
    game,
    { sound: true, ambient: false },
    new Set(),
    false,
    0,
    'sprouts.error.crossing',
  );

  assert.match(ready, /Toca un punto y luego otro/);
  assert.match(rejected, /class="sprouts-instructions error" aria-live="polite"/);
  assert.match(rejected, /La línea no puede cruzar otra/);
  setLocale('en');
});

test('offers in-game color changes while preserving the opponent color', () => {
  const game = new SproutsGame(2, players, () => 0.5);
  const html = renderSproutsGame(game, { sound: true, ambient: true }, new Set([0]));

  assert.match(html, /data-action="toggle-sprouts-color" data-i="0"/);
  assert.match(html, /id="sprouts-color-selector-0"/);
  assert.match(html, /data-sprouts-game-color="#FF004D" data-i="0">✓/);
  assert.doesNotMatch(html, /data-sprouts-game-color="#29ADFF" data-i="0"/);
});

test('renders the menu and contextual rules in English and Spanish', () => {
  setLocale('en');
  assert.match(
    renderSproutsMenu(true, () => 0.5),
    /Resume game/,
  );
  const english = renderSproutsRules();
  assert.equal((english.match(/class="rules-step"/g) ?? []).length, 4);
  assert.match(english, /Each spot holds three lines\. The number shows how many are left\./);
  assert.match(english, /The last player who can move wins/);
  const terminal = english.match(/<svg class="sprouts-rule-diagram win"[^>]*>(.*?)<\/svg>/)[1];
  assert.deepEqual(
    [...terminal.matchAll(/<text[^>]*>(\d)<\/text>/g)].map(([, value]) => value),
    ['0', '0', '1'],
  );
  assert.match(terminal, /class="sprouts-rule-last-move"[^>]*>Last move/);

  setLocale('es');
  const spanish = renderSproutsRules();
  assert.match(spanish, /Cada punto admite tres líneas/);
  assert.match(spanish, /Gana quien hace la última jugada válida/);
  setLocale('en');
});
