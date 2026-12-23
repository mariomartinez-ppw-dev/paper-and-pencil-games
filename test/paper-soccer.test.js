import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, legalMoves, playMove, restoreGame } from '../src/games/paper-soccer/Game.js';
import { paperSoccerPlayerPath, routeFromHash } from '../src/router.js';
import { normalizeStore } from '../src/state/app-store.js';
import { exportStore, parseImport } from '../src/state/data-transfer.js';

function play(path, initial = createGame()) {
  return path.reduce((state, destination) => {
    const next = playMove(state, destination);
    assert.ok(next, `Expected a legal move from ${state.ball} to ${destination}`);
    return next;
  }, initial);
}

test('moves are immutable and used segments cannot be repeated in either direction', () => {
  const initial = createGame();
  const next = play([[5, 5]], initial);
  assert.equal(playMove(next, [4, 5]), null);
  const returned = play(
    [
      [5, 6],
      [4, 5],
    ],
    next,
  );
  assert.equal(returned.turn, 0);
  assert.equal(returned.bounced, true);
  assert.equal(playMove(returned, [5, 5]), null);
  assert.deepEqual(initial, createGame());
});

test('diagonals can cross without visiting the intersection', () => {
  const state = play([
    [5, 6],
    [5, 5],
    [4, 6],
  ]);
  assert.equal(state.bounced, false);
  assert.deepEqual(
    state.moves.map(({ player }) => player),
    [0, 1, 0],
  );
});

test('the edge causes a bounce, blocks movement along the wall and keeps the ball inside', () => {
  const state = play([
    [3, 4],
    [2, 3],
    [1, 2],
    [0, 1],
  ]);
  assert.equal(state.turn, 1);
  assert.equal(state.bounced, true);
  assert.deepEqual(legalMoves(state), [
    [1, 0],
    [1, 1],
  ]);
  assert.deepEqual(restoreGame(state), state);
  assert.equal(playMove(state, [1, 1]).turn, 0);
});

test('the mouth center is an ordinary point and the posts cause a bounce', () => {
  const beforeMouth = play([
    [4, 4],
    [4, 3],
    [4, 2],
    [4, 1],
  ]);
  const center = playMove(beforeMouth, [4, 0]);
  assert.equal(center.done, false);
  assert.equal(center.bounced, false);
  assert.equal(center.turn, 1);
  const post = playMove(center, [3, 0]);
  assert.equal(post.turn, 1);
  assert.equal(post.bounced, true);
  assert.equal(playMove(post, [3, -1]), null);
  assert.equal(playMove(post, [2, 0]), null);
  assert.equal(playMove(post, [4, -1]).winner, 0);

  const otherPost = playMove(beforeMouth, [5, 0]);
  assert.equal(playMove(otherPost, [4, 0]).bounced, false);
  const outside = playMove(
    play([
      [3, 4],
      [2, 3],
      [2, 2],
      [2, 1],
    ]),
    [2, 0],
  );
  assert.equal(playMove(outside, [3, -1]), null);
});

test('a goal wins for its attacker for either end, including an own goal and a back corner', () => {
  const upper = [
    [4, 4],
    [4, 3],
    [4, 2],
    [4, 1],
    [4, 0],
    [3, -1],
  ];
  const lower = upper.map(([x, y]) => [x, 10 - y]);
  for (const [winner, path] of [upper, lower].entries()) {
    for (const first of [0, 1]) {
      const state = play(path, createGame(first));
      assert.equal(state.winner, winner);
      assert.equal(state.reason, 'goal');
      assert.deepEqual(legalMoves(state), []);
      assert.equal(playMove(state, [4, state.ball[1]]), null);
      assert.equal(state.moves.at(-1).player, 1 - first);
    }
  }
});

test('corners are legal but always leave the player who entered blocked', () => {
  const path = [
    [3, 4],
    [2, 3],
    [1, 2],
    [1, 1],
    [0, 0],
  ];
  for (const reflectX of [false, true]) {
    for (const reflectY of [false, true]) {
      const route = path.map(([x, y]) => [reflectX ? 8 - x : x, reflectY ? 10 - y : y]);
      const previous = play(route.slice(0, -1));
      const corner = route.at(-1);
      assert.ok(legalMoves(previous).some(([x, y]) => x === corner[0] && y === corner[1]));
      const result = playMove(previous, corner);
      assert.equal(result.winner, 1 - previous.turn);
      assert.equal(result.reason, 'blocked');
    }
  }
});

test('a newly visited interior point still has exits and passes the turn', () => {
  const state = play([
    [4, 4],
    [3, 4],
    [3, 5],
    [3, 6],
    [4, 6],
    [5, 6],
    [5, 5],
    [5, 4],
  ]);
  assert.equal(state.bounced, false);
  assert.equal(state.done, false);
  assert.equal(state.turn, state.first);
  assert.equal(legalMoves(state).length, 7);
});

test('exports restore the in-flight bounce and accept copies made before Paper Soccer', () => {
  const store = normalizeStore();
  const players = [
    { id: 'one', name: 'One', color: '#ff0000' },
    { id: 'two', name: 'Two', color: '#0000ff' },
  ];
  const active = {
    ...play([
      [3, 4],
      [2, 3],
      [1, 2],
      [0, 1],
    ]),
    players,
  };
  store.games.paperSoccer.active = active;
  assert.deepEqual(parseImport(exportStore(store)).games.paperSoccer.active, active);
  active.moves.push({ to: active.moves.at(-1).from });
  assert.equal(parseImport(exportStore(store)), null);

  const legacy = JSON.parse(exportStore(store));
  delete legacy.games.paperSoccer;
  delete legacy.settings.paperSoccerMoveSound;
  const loaded = parseImport(JSON.stringify(legacy));
  assert.equal(loaded.games.paperSoccer.active, null);
  assert.equal(loaded.settings.paperSoccerMoveSound, true);
});

test('Paper Soccer supports deep links to setup, play, scores and rules', () => {
  const prefix = '/games/paper-soccer';
  assert.equal(routeFromHash(`#${prefix}/setup/player-2`).name, 'paper-soccer-setup-player-2');
  assert.equal(routeFromHash(`#${prefix}/play`).name, 'paper-soccer-game');
  assert.equal(routeFromHash(`#${prefix}/how-to-play`).name, 'paper-soccer-rules');
  assert.equal(routeFromHash(`#${paperSoccerPlayerPath('one/two')}`).playerId, 'one/two');
});

test('imports require two distinct player IDs in Paper Soccer history', () => {
  const store = normalizeStore();
  const first = { id: 'one', name: 'One', color: '#ff0000' };
  const second = { id: 'two', name: 'Two', color: '#0000ff' };
  const entry = {
    date: '2026-12-22T00:00:00.000Z',
    winnerId: first.id,
    reason: 'goal',
    players: [first, second],
  };
  store.players = [first, second];
  store.games.paperSoccer.history.push(entry);
  assert.deepEqual(parseImport(exportStore(store)).games.paperSoccer.history, [entry]);

  for (const id of [first.id, '', undefined]) {
    entry.players[1] = { ...second, id };
    assert.equal(parseImport(exportStore(store)), null);
  }
});
