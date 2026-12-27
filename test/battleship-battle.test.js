import test from 'node:test';
import assert from 'node:assert/strict';
import { battleshipReplaySource, replayFrame } from '../src/game/replay.js';
import {
  applyAction,
  createGame,
  fire,
  placeFleet,
  restoreGame,
} from '../src/games/battleship/Game.js';
import {
  describePeekFleet,
  renderBattleBoard,
  renderBattleshipBattle,
  renderBattleshipGameOver,
} from '../src/games/battleship/battle-view.js';
import { createBattleshipSession } from '../src/games/battleship/session.js';
import { publicView } from '../src/games/battleship/views.js';

const fleet = [
  { id: 'cruiser', cells: [0, 1, 2] },
  { id: 'destroyer', cells: [12, 13] },
  { id: 'patrolBoat', cells: [24, 25] },
];
const otherFleet = fleet.map(({ id, cells }) => ({ id, cells: cells.map((cell) => cell + 3) }));

function ready(options = {}) {
  const state = applyAction(createGame({ size: 6, ...options }), placeFleet(0, fleet)).state;
  return applyAction(state, placeFleet(1, otherFleet)).state;
}

test('the shared battle renders only current targets and public results', () => {
  const session = createBattleshipSession(ready(), () => {});
  let html = renderBattleshipBattle(session.view());
  assert.match(html, /data-battle-side="1"[\s\S]+data-battle-side="0"/);
  assert.equal((html.match(/data-fire-player="0"/g) ?? []).length, 36);
  assert.doesNotMatch(html, /data-fire-player="1"|data-ship=/);
  assert.match(html, /Player 2’s waters/);

  assert.equal(session.fire(1, 0), null);
  const hit = session.fire(0, 3);
  html = renderBattleshipBattle(session.view(), hit);
  assert.equal((html.match(/data-fire-player="1"/g) ?? []).length, 36);
  assert.doesNotMatch(html, /data-fire-player="0"|data-ship=/);
  assert.doesNotMatch(html, /data-ship-orientation=/);
  assert.equal((html.match(/>Hit!<\/span>/g) ?? []).length, 2);
  assert.equal((html.match(/<path data-shot-stroke/g) ?? []).length, 2);
  assert.match(html, /data-shot-result="hit"/);

  const miss = session.fire(1, 4);
  html = renderBattleshipBattle(session.view(), miss);
  assert.match(
    html,
    /data-shot-result="miss"[^>]*>[\s]*<svg class="battleship-miss"[^>]*><path d="[^"]+Z"\/>/,
  );
  assert.equal((html.match(/<path data-shot-stroke/g) ?? []).length, 2);
});

test('Peek reveals only the holder’s fleet and respects its option', () => {
  const session = createBattleshipSession(ready(), () => {});
  const view = session.view();
  assert.deepEqual(session.peek(0).revealedShips, fleet);
  assert.deepEqual(session.peek(1).revealedShips, otherFleet);
  assert.equal(session.peek(2), null);
  const overlay = renderBattleBoard(view, 1, { peek: session.peek(1) });
  assert.equal((overlay.match(/data-ship=/g) ?? []).length, 3);
  assert.doesNotMatch(overlay, /data-fire-cell/);
  assert.doesNotMatch(renderBattleBoard(session.view(), 1), /data-ship=/);
  assert.match(describePeekFleet(6, session.peek(1)), /Cruiser: D1, E1, F1\./);
  assert.doesNotMatch(renderBattleshipBattle(view), /D1, E1, F1/);

  const disabled = createBattleshipSession(ready({ peek: false }), () => {});
  assert.equal(disabled.peek(0), null);
  assert.doesNotMatch(renderBattleshipBattle(disabled.view()), /data-battleship-peek/);
});

test('victory keeps intact ships hidden and rematch keeps the same options and players', () => {
  let saved = ready({ salvo: true });
  let savedPlayers;
  const players = [
    { id: 'ana', name: 'Ana & Ben' },
    { id: 'clara', name: 'Clara' },
  ];
  const session = createBattleshipSession(
    saved,
    (state, _draft, players) => {
      saved = state;
      savedPlayers = players;
    },
    { savedPlayers: players },
  );
  const targets = otherFleet.flatMap(({ cells }) => cells);
  const misses = [35, 34, 33, 32, 31, 30, 29, 28, 27];
  let shot;
  while (saved.phase === 'battle') {
    shot = session.fire(saved.turn, saved.turn === 0 ? targets.shift() : misses.shift());
    assert.ok(shot);
  }
  assert.equal(saved.winner, 0);
  assert.equal(session.peek(0), null);
  const drawing = renderBattleshipBattle(session.view(), shot, null, { locked: true });
  assert.equal((drawing.match(/data-ship=/g) ?? []).length, 3);
  assert.equal((drawing.match(/class="battleship-strike"/g) ?? []).length, 3);
  assert.equal((drawing.match(/data-sunk-stroke/g) ?? []).length, 3);
  assert.doesNotMatch(drawing, /battleship-smoke/);
  assert.doesNotMatch(drawing, /data-action="show-result"|data-fire-cell|data-battleship-peek/);
  const html = renderBattleshipGameOver(session.view());
  assert.equal((html.match(/data-ship=/g) ?? []).length, 3);
  for (const action of [
    'show-result',
    'view-final-board',
    'replay-open',
    'battleship-rematch',
    'battleship-menu',
  ]) {
    assert.equal((html.match(new RegExp(`data-action="${action}"`, 'g')) ?? []).length, 2);
  }
  assert.match(html, /You won!/);
  assert.match(html, /You lost/);
  assert.match(html, /aria-label="Ana &amp; Ben"/);
  assert.doesNotMatch(html, /data-fire-cell|data-battleship-peek/);

  const restored = restoreGame(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(restored, saved);
  const replay = battleshipReplaySource(restored);
  assert.deepEqual(
    replay.moves.map(({ player }) => player),
    [0, 0, 0, 1, 1, 0, 0, 0, 1, 0],
  );
  const initial = replayFrame('battleship', replay, 0);
  assert.equal(initial.boards[1].shots.length, 0);
  const frame = replayFrame('battleship', replay, 3);
  assert.equal(frame.boards[1].shots.at(-1).result, 'sunk');
  const replayHtml = renderBattleshipBattle(publicView(frame), null, {
    moveIndex: 3,
    totalMoves: replay.moves.length,
    speed: 1,
    playing: false,
    viewerSide: 1,
  });
  assert.equal((replayHtml.match(/data-ship=/g) ?? []).length, 1);
  assert.equal((replayHtml.match(/data-sunk-stroke/g) ?? []).length, 1);
  assert.match(replayHtml, /d="M250 69Q132 72 14 69".*d="M250 69Q268 72 286 69"/);
  const notice = renderBattleshipBattle(publicView(frame), frame.boards[1].shots.at(-1));
  const masks = [...notice.matchAll(/<mask id="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(masks.length, 3);
  assert.equal(new Set(masks).size, masks.length);
  for (const id of masks) assert.ok(notice.includes(`mask="url(#${id})"`));
  assert.match(replayHtml, /replay-controls floating-window top replay-controls-centered/);
  assert.doesNotMatch(replayHtml, /data-fire-cell|data-battleship-peek|open-game-options/);
  assert.deepEqual(replayFrame('battleship', replay, replay.moves.length), saved);
  session.start();
  assert.deepEqual(saved.options, { size: 6, salvo: true, peek: true });
  assert.deepEqual(
    saved.boards.map(({ fleet }) => fleet),
    [null, null],
  );
  assert.equal(session.view().player, 0);
  assert.deepEqual(session.view().players, players);
  assert.deepEqual(savedPlayers, players);
});

test('restoring battle replays turns and rejects inconsistent shot results and ordering', () => {
  let state = ready({ salvo: true });
  for (const [player, cell] of [
    [0, 3],
    [0, 4],
    [0, 5],
    [1, 35],
    [1, 34],
  ]) {
    state = applyAction(state, fire(player, cell)).state;
  }
  const saved = JSON.parse(JSON.stringify(state));
  assert.deepEqual(restoreGame(saved), state);
  assert.equal(state.turn, 0);
  assert.equal(state.shotsRemaining, 3);
  const wrongResult = structuredClone(saved);
  wrongResult.boards[1].shots[0].result = 'miss';
  assert.equal(restoreGame(wrongResult), null);
  const wrongOrder = structuredClone(saved);
  wrongOrder.boards[1].shots.reverse();
  assert.equal(restoreGame(wrongOrder), null);
  assert.equal(restoreGame({ ...saved, turn: 1 }), null);
});
