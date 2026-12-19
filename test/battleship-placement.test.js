import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, restoreGame } from '../src/games/battleship/Game.js';
import { renderBattleshipMenu, renderBattleshipRules } from '../src/games/battleship/menu-view.js';
import { renderBattleshipPlacement } from '../src/games/battleship/placement-view.js';
import { previewDraftShip } from '../src/games/battleship/placement.js';
import { createBattleshipSession } from '../src/games/battleship/session.js';
import { normalizeStore } from '../src/state/app-store.js';
import { exportStore, parseImport } from '../src/state/data-transfer.js';
import { routeFromHash } from '../src/router.js';

const fleet = [
  { id: 'cruiser', cells: [0, 1, 2] },
  { id: 'destroyer', cells: [12, 13] },
  { id: 'patrolBoat', cells: [24, 25] },
];

test('draft movement previews show both ends of a conflict and clip positions beyond the board', () => {
  const moved = previewDraftShip(6, fleet, 'cruiser', { row: 0, column: 3 });
  assert.equal(moved.valid, true);
  assert.deepEqual(moved.ship.cells, [3, 4, 5]);
  const rotated = previewDraftShip(6, [moved.ship, ...fleet.slice(1)], 'cruiser', {
    row: 0,
    column: 3,
    rotate: true,
  });
  assert.equal(rotated.valid, true);
  assert.deepEqual(rotated.ship.cells, [3, 9, 15]);
  const edge = previewDraftShip(6, fleet, 'cruiser', { row: 0, column: 4 });
  assert.equal(edge.valid, false);
  assert.deepEqual(edge.ship.cells, [4, 5]);
  assert.deepEqual(edge.conflicts, [4, 5]);
  const touching = previewDraftShip(6, fleet, 'cruiser', { row: 1, column: 2 });
  assert.equal(touching.valid, false);
  assert.deepEqual(touching.conflicts, [8, 13]);
  assert.deepEqual(fleet[0].cells, [0, 1, 2]);
});

test('Ready gates P2 behind a handoff that contains no fleet, including after restore', () => {
  let saved = createGame({ size: 6 });
  const save = (state) => {
    saved = state;
  };
  let flow = createBattleshipSession(saved, save, { random: () => 0 });
  assert.equal(flow.view().player, 0);
  assert.equal(flow.view().fleet.length, 3);
  flow.place('edit');
  assert.equal(flow.view().selected, null);
  flow.place('ship', 'cruiser');
  assert.equal(flow.view().selected, 'cruiser');
  flow.place('move', { row: 5, column: 5 });
  assert.equal(flow.view().preview.valid, false);
  flow.place('ready');
  assert.equal(saved.boards[0].fleet, null);

  flow.place('ship', 'cruiser');
  flow.place('ready');
  assert.deepEqual(flow.view(), { stage: 'pass' });
  const handoff = renderBattleshipPlacement(flow.view());
  assert.doesNotMatch(handoff, /battleship-board|data-ship=|grid-area/);
  const firstFleet = saved.boards[0].fleet;

  saved = restoreGame(JSON.parse(JSON.stringify(saved)));
  flow = createBattleshipSession(saved, save, { random: () => 0.8 });
  assert.deepEqual(flow.view(), { stage: 'pass' });
  flow.place('pass');
  assert.equal(flow.view().player, 1);
  assert.notDeepEqual(flow.view().fleet, firstFleet);
  flow.leave();
  assert.deepEqual(flow.view(), { stage: 'pass' });
  flow.place('pass');
  flow.place('ready');
  assert.equal(saved.phase, 'battle');
  assert.equal(saved.turn, 0);
  assert.deepEqual(saved.boards[0].fleet, firstFleet);
  assert.equal(flow.view().stage, 'battle');
  assert.deepEqual(
    flow.view().boards.map(({ revealedShips }) => revealedShips),
    [[], []],
  );
});

test('Battleship placement survives export and import and malformed fleets are rejected', () => {
  const store = normalizeStore();
  const flow = createBattleshipSession(null, (state) => {
    store.games.battleship.active = state;
  });
  flow.start();
  flow.place('ready');
  const imported = parseImport(exportStore(store));
  assert.deepEqual(imported.games.battleship.active, store.games.battleship.active);
  store.games.battleship.active.boards[0].fleet[0].cells[0] = -1;
  assert.equal(parseImport(exportStore(store)), null);
});

test('next game options round trip independently of a match already in progress', () => {
  const continuing = createGame({ size: 8 });
  const options = { size: 10, salvo: true, peek: false };
  const store = normalizeStore({ games: { battleship: { active: continuing, options } } });
  store.settings.battleshipMoveSound = false;
  const imported = parseImport(exportStore(store));
  assert.deepEqual(imported.games.battleship, { active: continuing, options, draft: null });
  assert.equal(imported.settings.battleshipMoveSound, false);

  const oldStore = JSON.parse(exportStore(store));
  delete oldStore.games.battleship.options;
  delete oldStore.settings.battleshipMoveSound;
  assert.deepEqual(
    parseImport(JSON.stringify(oldStore)).games.battleship.options,
    continuing.options,
  );
  assert.equal(parseImport(JSON.stringify(oldStore)).settings.battleshipMoveSound, true);
  oldStore.games.battleship.options = { ...options, size: 9 };
  assert.equal(parseImport(JSON.stringify(oldStore)), null);

  const flow = createBattleshipSession(continuing, (state) => {
    store.games.battleship.active = state;
  });
  assert.equal(flow.view().size, 8);
  flow.start(options);
  assert.equal(flow.view().size, 10);
  assert.deepEqual(store.games.battleship.active.options, options);
});

test('valid draft edits survive storage for both players without exposing the handoff', () => {
  const store = normalizeStore({ games: { battleship: { active: createGame({ size: 6 }) } } });
  const saved = store.games.battleship;
  const save = (active, draft) => Object.assign(saved, { active, draft });
  const resume = () => {
    const entry = parseImport(exportStore(store)).games.battleship;
    return createBattleshipSession(entry.active, save, { savedDraft: entry.draft });
  };

  for (const player of [0, 1]) {
    saved.draft = { player, fleet };
    let session = resume();
    if (player === 1) {
      assert.deepEqual(session.view(), { stage: 'pass' });
      session.place('pass');
    }
    session.place('edit');
    session.place('cell', '0');
    session.place('move', { row: 0, column: 3 });
    session.place('rotate');
    session.place('move', { row: 5, column: 5 });
    assert.equal(session.view().preview.valid, false);
    assert.equal(saved.active.boards[player].fleet, null);
    assert.deepEqual(saved.draft.fleet[0].cells, [3, 9, 15]);

    session = resume();
    if (player === 1) {
      assert.deepEqual(session.view(), { stage: 'pass' });
      session.place('pass');
    }
    assert.deepEqual(session.view().fleet[0].cells, [3, 9, 15]);
    assert.equal(session.view().preview, null);
    session.place('ready');
    assert.equal(saved.draft, null);
    assert.deepEqual(saved.active.boards[player].fleet[0].cells, [3, 9, 15]);
  }
  assert.equal(saved.active.phase, 'battle');
});

test('Battleship menu links to its illustrated rules and renders the saved options', () => {
  const options = { size: 6, salvo: true, peek: false };
  const menu = renderBattleshipMenu(false, false, {}, options);
  assert.match(menu, /<h1>Sea Battle<\/h1>/);
  assert.match(menu, /data-battleship="rules"/);
  assert.match(menu, /<option value="6" selected>6 × 6 · 3, 2, 2</);
  assert.match(menu, /data-battleship-option="salvo"[^>]* checked/);
  assert.match(menu, /data-battleship-option="peek" aria-describedby="battleship-peek-help">/);
  assert.match(menu, /Hold to see your fleet\./);
  assert.equal(routeFromHash('#/games/battleship/how-to-play').name, 'battleship-rules');
  const rules = renderBattleshipRules();
  assert.equal((rules.match(/class="rules-step"/g) ?? []).length, 4);
  assert.match(rules, /<h2>How to play<\/h2>/);
  assert.match(rules, /Find and sink the hidden fleet!/);
  assert.match(rules, /Hide your fleet/);
  assert.match(
    rules,
    /Place your ships while your rival looks away\. Hold Peek to check them later\./,
  );
  assert.match(rules, /<p>A ship sinks when every square is hit\.<\/p>/);
  assert.match(rules, /Sink the whole fleet first/);
  assert.equal((rules.match(/battleship-rule-ship sunk/g) ?? []).length, 4);
  const revisedRules = renderBattleshipRules(options);
  assert.doesNotMatch(revisedRules, /Hold Peek/);
  assert.equal((revisedRules.match(/battleship-rule-ship sunk/g) ?? []).length, 3);
});
