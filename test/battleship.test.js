import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, createGame, fire, placeFleet } from '../src/games/battleship/Game.js';
import { LocalHuman } from '../src/games/battleship/controllers.js';
import { fleetSpec, randomFleet, validateFleet } from '../src/games/battleship/fleet.js';
import { publicView, viewFor } from '../src/games/battleship/views.js';

const fleet = [
  { id: 'cruiser', cells: [0, 1, 2] },
  { id: 'destroyer', cells: [12, 13] },
  { id: 'patrolBoat', cells: [24, 25] },
];

function ready(options) {
  const initial = createGame({ size: 6, ...options });
  const placement = applyAction(initial, placeFleet(0, fleet)).state;
  return applyAction(placement, placeFleet(1, fleet)).state;
}

test('Battleship defaults and fleet sizes match the three supported boards', () => {
  assert.deepEqual(createGame().options, { size: 8, salvo: false, peek: true });
  assert.deepEqual(
    [6, 8, 10].map((size) => fleetSpec(size).map(({ length }) => length)),
    [
      [3, 2, 2],
      [4, 3, 3, 2],
      [5, 4, 3, 3, 2],
    ],
  );
  assert.throws(() => createGame({ size: 7 }), RangeError);
});

test('random fleets are valid for every board size and support a deterministic source', () => {
  let seed = 42;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (const size of [6, 8, 10]) {
    const first = randomFleet(size, () => 0);
    assert.deepEqual(
      first,
      randomFleet(size, () => 0),
    );
    assert.equal(validateFleet(size, first), true);
    for (let i = 0; i < 15; i++) assert.equal(validateFleet(size, randomFleet(size, random)), true);
  }
});

test('placement accepts vertical and horizontal ships and rejects invalid fleets', () => {
  const initial = createGame({ size: 6 });
  const withCells = (index, cells) =>
    fleet.map((ship, i) => (index === i ? { ...ship, cells } : ship));
  assert.equal(validateFleet(6, fleet), true);
  assert.equal(validateFleet(6, withCells(2, [30, 24])), true);
  const sparseCells = [0, 1, 2];
  delete sparseCells[1];
  const invalid = [
    withCells(0, [4, 5, 6]), // wraps around the row
    withCells(0, [0, 1, 7]), // bends
    withCells(0, [0, 2, 3]), // has a gap
    withCells(0, [0, 0, 1]), // duplicates a cell
    withCells(0, [-1, 0, 1]),
    withCells(0, [0, 1, 36]),
    withCells(0, [0, 1, 2.5]),
    withCells(0, sparseCells),
    withCells(0, [0, 1]),
    withCells(1, [1, 2]), // overlaps
    withCells(1, [6, 7]), // touches an edge
    withCells(1, [9, 10]), // touches a corner
    [fleet[0], fleet[1], fleet[1]],
    fleet.slice(1),
  ];
  for (const ships of invalid) assert.equal(applyAction(initial, placeFleet(0, ships)), null);
  assert.deepEqual(initial, createGame({ size: 6 }));
});

test('each player places once, and P1 starts once both fleets are ready', () => {
  const initial = createGame({ size: 6, peek: false });
  const input = structuredClone(fleet);
  const placed = applyAction(initial, placeFleet(1, input)).state;
  assert.equal(placed.phase, 'placement');
  assert.equal(placed.turn, null);
  assert.equal(placed.options.peek, false);
  assert.equal(applyAction(placed, fire(1, 0)), null);
  assert.equal(applyAction(placed, placeFleet(1, fleet)), null);
  assert.equal(applyAction(placed, placeFleet(2, fleet)), null);
  input[0].cells[0] = 35;
  assert.deepEqual(placed.boards[1].fleet, fleet);
  assert.equal(initial.boards[1].fleet, null);
  const battle = applyAction(placed, placeFleet(0, fleet)).state;
  assert.equal(battle.phase, 'battle');
  assert.equal(battle.turn, 0);
  assert.equal(applyAction(battle, placeFleet(1, fleet)), null);
});

test('a standard turn ends on hit or miss and rejected shots preserve state', () => {
  const battle = ready();
  assert.equal(applyAction(battle, fire(1, 0)), null);
  for (const cell of [-1, 36, 1.5, '0']) assert.equal(applyAction(battle, fire(0, cell)), null);
  const hit = applyAction(battle, fire(0, 0));
  assert.deepEqual(hit.shot, { player: 0, cell: 0, result: 'hit' });
  assert.equal(hit.state.turn, 1);
  const miss = applyAction(hit.state, fire(1, 35));
  assert.deepEqual(miss.shot, { player: 1, cell: 35, result: 'miss' });
  assert.equal(miss.state.turn, 0);
  assert.equal(applyAction(miss.state, fire(0, 0)), null);
  assert.deepEqual(battle.boards[1].shots, []);
  hit.shot.result = 'miss';
  assert.equal(hit.state.boards[1].shots[0].result, 'hit');
});

test('sinking a ship names it, and sinking the final ship ends the game', () => {
  let state = ready();
  const shots = fleet.flatMap(({ cells }) => cells);
  shots.forEach((cell, index) => {
    const result = applyAction(state, fire(0, cell));
    state = result.state;
    if (index === 2) {
      assert.deepEqual(result.shot, { player: 0, cell, result: 'sunk', shipId: 'cruiser' });
      assert.equal(state.turn, 1);
    }
    if (index < shots.length - 1) state = applyAction(state, fire(1, index + 3)).state;
  });
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 0);
  assert.equal(state.turn, null);
  assert.equal(state.shotsRemaining, 0);
  assert.equal(applyAction(state, fire(1, 35)), null);
  assert.deepEqual(
    publicView(state).boards.map(({ revealedShips }) => revealedShips),
    [fleet, fleet],
  );
  assert.deepEqual(viewFor(state, 1).opponentBoard.revealedShips, []);
});

test('Salvo counts ships still afloat when the turn starts and stops immediately on victory', () => {
  let state = ready({ salvo: true });
  assert.equal(state.shotsRemaining, 3);
  state = applyAction(state, fire(0, 12)).state;
  assert.equal(state.shotsRemaining, 2);
  assert.equal(state.turn, 0);
  assert.equal(applyAction(state, fire(0, 12)), null);
  state = applyAction(state, fire(0, 13)).state;
  assert.equal(state.shotsRemaining, 1);
  state = applyAction(state, fire(0, 0)).state;
  assert.equal(state.turn, 1);
  assert.equal(state.shotsRemaining, 2);
  for (const cell of [35, 34]) state = applyAction(state, fire(1, cell)).state;
  assert.equal(state.turn, 0);
  assert.equal(state.shotsRemaining, 3);
  for (const cell of [1, 2, 24]) state = applyAction(state, fire(0, cell)).state;
  assert.equal(state.shotsRemaining, 1);
  state = applyAction(state, fire(1, 33)).state;
  state = applyAction(state, fire(0, 25)).state;
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 0);
  assert.equal(state.shotsRemaining, 0);
});

test('public and private views hide unannounced positions and hold no state references', () => {
  let state = applyAction(createGame({ size: 6 }), placeFleet(0, fleet)).state;
  assert.deepEqual(publicView(state).boards[0].revealedShips, []);
  assert.deepEqual(viewFor(state, 1).opponentBoard.revealedShips, []);
  assert.deepEqual(viewFor(state, 0).ownBoard.revealedShips, fleet);
  state = applyAction(state, placeFleet(1, fleet)).state;

  state = applyAction(state, fire(0, 0)).state;
  const partial = viewFor(state, 0).opponentBoard;
  assert.deepEqual(partial.shots, [{ player: 0, cell: 0, result: 'hit' }]);
  assert.deepEqual(partial.revealedShips, []);
  assert.deepEqual(partial.fleet[0], { id: 'cruiser', length: 3, sunk: false });
  for (const [miss, hit] of [
    [35, 1],
    [34, 2],
  ]) {
    state = applyAction(state, fire(1, miss)).state;
    state = applyAction(state, fire(0, hit)).state;
  }
  const shared = publicView(state);
  const privateView = viewFor(state, 0);
  assert.deepEqual(shared.boards[1].revealedShips, [fleet[0]]);
  assert.equal(shared.boards[1].fleet[0].sunk, true);
  assert.deepEqual(privateView.opponentBoard, shared.boards[1]);
  assert.deepEqual(privateView.ownBoard.revealedShips, fleet);
  shared.options.peek = false;
  shared.boards[1].shots[0].cell = 35;
  shared.boards[1].revealedShips[0].cells.length = 0;
  privateView.ownBoard.revealedShips[0].cells.length = 0;
  assert.equal(state.options.peek, true);
  assert.equal(state.boards[1].shots[0].cell, 0);
  assert.deepEqual(
    state.boards.map((board) => board.fleet),
    [fleet, fleet],
  );
});

test('a JSON round trip preserves state, views and the next action', () => {
  const { state } = applyAction(ready({ salvo: true }), fire(0, 12));
  const restored = JSON.parse(JSON.stringify(state));
  assert.deepEqual(restored, state);
  assert.deepEqual(publicView(restored), publicView(state));
  assert.deepEqual(viewFor(restored, 1), viewFor(state, 1));
  assert.deepEqual(applyAction(restored, fire(0, 13)), applyAction(state, fire(0, 13)));
});

test('LocalHuman sends actions for the player bound by its view', () => {
  const human = new LocalHuman();
  const actions = [];
  assert.equal(human.fire(0), false);
  human.update(viewFor(createGame(), 1), (action) => {
    actions.push(action);
    return action.type === 'placeFleet';
  });
  assert.equal(human.placeFleet(fleet), true);
  assert.equal(human.fire(0), false);
  assert.deepEqual(actions, [placeFleet(1, fleet), fire(1, 0)]);
});
