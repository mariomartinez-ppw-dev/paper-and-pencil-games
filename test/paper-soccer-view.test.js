import assert from 'node:assert/strict';
import test from 'node:test';
import { replayFrame } from '../src/game/replay.js';
import { createGame, playMove, restoreGame } from '../src/games/paper-soccer/Game.js';
import { renderPaperSoccerGame } from '../src/games/paper-soccer/view.js';
import { setLocale } from '../src/i18n.js';

const players = [
  { name: 'Ana', color: '#FFEC27' },
  { name: '<Luis>', color: '#1D2B53' },
];

const goal = [
  [4, 4],
  [4, 3],
  [4, 2],
  [4, 1],
  [4, 0],
  [4, -1],
];
const blocked = [
  [3, 4],
  [2, 3],
  [1, 2],
  [1, 1],
  [0, 0],
];

function match(first, path) {
  return { ...path.reduce(playMove, createGame(first)), players };
}

function messages(game, locale) {
  setLocale(locale);
  return Array.from(
    renderPaperSoccerGame(game, {}, new Set(), { gameOver: true }).matchAll(
      /<p class="result-message">([^<]*)<\/p>/g,
    ),
    ([, message]) => message,
  );
}

test('results address each side for a goal, own goal and blocked ball in both languages', () => {
  assert.deepEqual(messages(match(0, goal), 'en'), [
    'You scored an own goal',
    '&lt;Luis&gt; scored an own goal',
  ]);
  assert.deepEqual(messages(match(0, goal), 'es'), [
    'Metiste gol en propia puerta',
    '&lt;Luis&gt; metió gol en propia puerta',
  ]);
  assert.deepEqual(messages(match(1, goal), 'en'), ['Ana scored', 'You scored!']);
  assert.deepEqual(messages(match(1, goal), 'es'), ['Ana metió gol', '¡Metiste gol!']);
  assert.deepEqual(messages(match(0, blocked), 'en'), [
    'Ana ran out of moves',
    'You ran out of moves',
  ]);
  assert.deepEqual(messages(match(0, blocked), 'es'), [
    'Ana se quedó sin movimientos',
    'Te quedaste sin movimientos',
  ]);
});

test('both players can replay from the result dialog only', () => {
  setLocale('en');
  for (const game of [match(1, goal), match(0, goal), match(0, blocked)]) {
    const [board, dialog] = renderPaperSoccerGame(game, {}, new Set(), { gameOver: true }).split(
      '<dialog id="game-result"',
    );
    const actions = (html) =>
      Array.from(
        html.matchAll(/data-action="([^"]+)"[^>]* data-i="([01])"/g),
        ([, action, side]) => [action, side],
      );

    assert.deepEqual(actions(board), [
      ['show-result', '1'],
      ['show-result', '0'],
    ]);
    assert.doesNotMatch(board, /data-action="replay-open"/);
    assert.deepEqual(
      actions(dialog),
      ['1', '0'].flatMap((side) =>
        ['view-final-board', 'replay-open', 'paper-soccer-rematch', 'paper-soccer-menu'].map(
          (action) => [action, side],
        ),
      ),
    );
  }
});

test('replay restores a continued match, shows bounces and leaves the source untouched', () => {
  const opening = match(0, [
    [3, 4],
    [2, 3],
    [1, 2],
    [0, 1],
  ]);
  const restored = restoreGame(JSON.parse(JSON.stringify(opening)));
  const suffix = [
    [1, 0],
    [2, 1],
    [1, 1],
    [0, 0],
  ];
  const completed = { ...suffix.reduce(playMove, restored), players };
  const initialSnapshot = JSON.stringify(completed);

  const frame = replayFrame('paper-soccer', completed, 5);
  assert.deepEqual(frame.moves, completed.moves.slice(0, 5));
  assert.equal(frame.turn, opening.turn);
  assert.equal(frame.bounced, true);
  const html = renderPaperSoccerGame(frame, {}, new Set(), {
    replay: { moveIndex: 5, totalMoves: 8, playing: false, speed: 1, viewerSide: 0 },
  });
  assert.doesNotMatch(html, /data-point=|data-action="open-game-options"/);
  assert.match(html, /data-soccer-bounce/);
  const { replaying, ...final } = replayFrame('paper-soccer', completed, 8);
  assert.equal(replaying, true);
  assert.deepEqual(final, completed);
  assert.equal(JSON.stringify(completed), initialSnapshot);
});

test('only destinations that allow another move use the bounce marker and label', () => {
  setLocale('en');
  const game = match(0, blocked.slice(0, -1));
  const html = renderPaperSoccerGame(game, {}, new Set());
  const corner = html.match(/<button[^>]+data-point="0,0"[^>]*>/)?.[0];
  const edge = html.match(/<button[^>]+data-point="0,1"[^>]*>/)?.[0];

  assert.ok(corner);
  assert.doesNotMatch(corner, /soccer-target-bounce|Bounce/);
  assert.match(edge, /soccer-target-bounce.*Bounce/);
});
